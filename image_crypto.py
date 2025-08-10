#!/usr/bin/env python3
"""
File Encryption and Decryption Tool with Compression
A secure tool for encrypting and decrypting any file type using AES encryption and zlib compression.
"""

import os
import sys
import argparse
import zlib
from pathlib import Path
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.backends import default_backend
import secrets
import getpass

class FileCrypto:
    """Handles encryption and decryption of files using AES-256 with compression."""
    
    def __init__(self):
        self.backend = default_backend()
        self.key_size = 32  # 256-bit key
        self.iv_size = 16   # 128-bit IV
        
    def derive_key(self, password: str, salt: bytes) -> bytes:
        """Derive a secure key from password using PBKDF2."""
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=self.key_size,
            salt=salt,
            iterations=100000,
            backend=self.backend
        )
        return kdf.derive(password.encode())
    
    def compress_data(self, data: bytes) -> bytes:
        """Compress data using zlib."""
        return zlib.compress(data, level=9)  # Maximum compression
    
    def decompress_data(self, compressed_data: bytes) -> bytes:
        """Decompress data using zlib."""
        return zlib.decompress(compressed_data)
    
    def encrypt_file(self, input_path: str, output_path: str, password: str) -> bool:
        """Encrypt a file with compression."""
        try:
            print(f"Reading file: {input_path}")
            # Read the file
            with open(input_path, 'rb') as f:
                file_data = f.read()
            
            original_size = len(file_data)
            print(f"Original file size: {self.format_size(original_size)}")
            
            # Compress the data first
            print("Compressing data...")
            compressed_data = self.compress_data(file_data)
            compressed_size = len(compressed_data)
            compression_ratio = (1 - compressed_size / original_size) * 100
            print(f"Compressed size: {self.format_size(compressed_size)} "
                  f"({compression_ratio:.1f}% compression)")
            
            # Store original filename
            filename = os.path.basename(input_path)
            filename_bytes = filename.encode('utf-8')
            filename_length = len(filename_bytes).to_bytes(2, byteorder='big')
            
            # Combine filename info with compressed data
            data_to_encrypt = filename_length + filename_bytes + compressed_data
            
            # Generate salt and IV
            salt = secrets.token_bytes(16)
            iv = secrets.token_bytes(self.iv_size)
            
            # Derive key from password
            key = self.derive_key(password, salt)
            
            # Create cipher
            cipher = Cipher(
                algorithms.AES(key),
                modes.CBC(iv),
                backend=self.backend
            )
            encryptor = cipher.encryptor()
            
            # Pad the data to be multiple of 16 bytes
            padding_length = 16 - (len(data_to_encrypt) % 16)
            padded_data = data_to_encrypt + bytes([padding_length] * padding_length)
            
            # Encrypt the data
            print("Encrypting data...")
            encrypted_data = encryptor.update(padded_data) + encryptor.finalize()
            
            # Write encrypted file with salt and IV prepended
            with open(output_path, 'wb') as f:
                f.write(salt + iv + encrypted_data)
            
            final_size = os.path.getsize(output_path)
            print(f"Final encrypted size: {self.format_size(final_size)}")
            
            return True
            
        except Exception as e:
            print(f"Encryption failed: {str(e)}")
            return False
    
    def decrypt_file(self, input_path: str, output_path: str, password: str) -> bool:
        """Decrypt a file with decompression."""
        try:
            print(f"Reading encrypted file: {input_path}")
            # Read the encrypted file
            with open(input_path, 'rb') as f:
                encrypted_data = f.read()
            
            # Extract salt, IV, and encrypted content
            salt = encrypted_data[:16]
            iv = encrypted_data[16:32]
            encrypted_content = encrypted_data[32:]
            
            # Derive key from password
            key = self.derive_key(password, salt)
            
            # Create cipher
            cipher = Cipher(
                algorithms.AES(key),
                modes.CBC(iv),
                backend=self.backend
            )
            decryptor = cipher.decryptor()
            
            # Decrypt the data
            print("Decrypting data...")
            decrypted_padded = decryptor.update(encrypted_content) + decryptor.finalize()
            
            # Remove padding
            padding_length = decrypted_padded[-1]
            decrypted_data = decrypted_padded[:-padding_length]
            
            # Extract filename
            filename_length = int.from_bytes(decrypted_data[:2], byteorder='big')
            filename_bytes = decrypted_data[2:2+filename_length]
            original_filename = filename_bytes.decode('utf-8')
            
            # Extract compressed file data
            compressed_file_data = decrypted_data[2+filename_length:]
            
            # Decompress the data
            print("Decompressing data...")
            file_data = self.decompress_data(compressed_file_data)
            
            # Use original filename if output not specified
            if not output_path:
                output_path = original_filename
            
            # Write decompressed file
            with open(output_path, 'wb') as f:
                f.write(file_data)
            
            print(f"Restored original filename: {original_filename}")
            print(f"Decompressed size: {self.format_size(len(file_data))}")
            
            return True
            
        except zlib.error as e:
            print(f"Decompression failed: {str(e)}")
            return False
        except Exception as e:
            print(f"Decryption failed: {str(e)}")
            return False
    
    def format_size(self, size_bytes: int) -> str:
        """Format file size in human readable format."""
        if size_bytes == 0:
            return "0 B"
        
        size_names = ["B", "KB", "MB", "GB", "TB"]
        import math
        i = int(math.floor(math.log(size_bytes, 1024)))
        p = math.pow(1024, i)
        s = round(size_bytes / p, 2)
        return f"{s} {size_names[i]}"

def get_password(confirm: bool = False) -> str:
    """Get password from user input."""
    while True:
        password = getpass.getpass("Enter password: ")
        if not password:
            print("Password cannot be empty!")
            continue
            
        if len(password) < 8:
            print("Password must be at least 8 characters long!")
            continue
            
        if confirm:
            confirm_password = getpass.getpass("Confirm password: ")
            if password != confirm_password:
                print("Passwords do not match!")
                continue
                
        return password

def main():
    """Main function to handle command-line interface."""
    parser = argparse.ArgumentParser(
        description="Encrypt or decrypt files using AES-256 encryption with compression"
    )
    
    parser.add_argument(
        "action",
        choices=["encrypt", "decrypt"],
        help="Action to perform"
    )
    
    parser.add_argument(
        "input_file",
        help="Path to input file"
    )
    
    parser.add_argument(
        "-o", "--output",
        help="Path to output file (optional)"
    )
    
    parser.add_argument(
        "-p", "--password",
        help="Password for encryption/decryption (optional, will prompt if not provided)"
    )
    
    args = parser.parse_args()
    
    # Validate input file
    if not os.path.isfile(args.input_file):
        print(f"Error: Input file '{args.input_file}' does not exist.")
        sys.exit(1)
    
    # Generate output filename if not provided
    if not args.output:
        input_path = Path(args.input_file)
        if args.action == "encrypt":
            output_path = str(input_path.with_suffix(input_path.suffix + ".enc"))
        else:
            # For decryption, we'll get the original filename from the encrypted file
            output_path = None
    else:
        output_path = args.output
    
    # Get password
    if args.password:
        password = args.password
        if len(password) < 8:
            print("Error: Password must be at least 8 characters long!")
            sys.exit(1)
    else:
        password = get_password(confirm=(args.action == "encrypt"))
    
    # Initialize crypto handler
    crypto = FileCrypto()
    
    # Perform action
    if args.action == "encrypt":
        print(f"Encrypting {args.input_file}...")
        if crypto.encrypt_file(args.input_file, output_path, password):
            print(f"✓ Successfully encrypted to {output_path}")
        else:
            print("✗ Encryption failed!")
            sys.exit(1)
    else:
        print(f"Decrypting {args.input_file}...")
        if crypto.decrypt_file(args.input_file, output_path, password):
            print(f"✓ Successfully decrypted!")
        else:
            print("✗ Decryption failed! (Wrong password or corrupted file)")
            sys.exit(1)

if __name__ == "__main__":
    main()
