#!/usr/bin/env python3
"""
Simple verification script to check if the image_crypto.py is properly structured.
This script doesn't require external dependencies.
"""

import os
import sys

def verify_image_crypto():
    """Verify the image_crypto.py file structure."""
    print("Verifying Image Crypto Tool Setup...")
    
    # Check if image_crypto.py exists
    if not os.path.exists('image_crypto.py'):
        print("❌ image_crypto.py not found")
        return False
    
    # Read and verify basic structure
    try:
        with open('image_crypto.py', 'r') as f:
            content = f.read()
            
        checks = [
            ('AES encryption', 'AES(' in content),
            ('PBKDF2 key derivation', 'PBKDF2HMAC' in content),
            ('Command-line interface', 'argparse' in content),
            ('ImageCrypto class', 'class ImageCrypto' in content),
            ('Encrypt method', 'def encrypt_image' in content),
            ('Decrypt method', 'def decrypt_image' in content),
            ('Main function', 'def main():' in content),
        ]
        
        all_passed = True
        for check_name, passed in checks:
            status = "✓" if passed else "❌"
            print(f"{status} {check_name}")
            if not passed:
                all_passed = False
        
        return all_passed
        
    except Exception as e:
        print(f"❌ Error reading file: {e}")
        return False

def show_installation_help():
    """Show installation instructions."""
    print("\n" + "="*50)
    print("INSTALLATION INSTRUCTIONS")
    print("="*50)
    print("1. Install Python 3.7+ from python.org")
    print("2. Install dependencies:")
    print("   pip install cryptography Pillow")
    print("   OR")
    print("   python -m pip install cryptography Pillow")
    print("3. Run the tool:")
    print("   python image_crypto.py encrypt input.jpg")
    print("   python image_crypto.py decrypt input.jpg.enc")
    print("4. Run tests:")
    print("   python test_image_crypto.py")
    print("="*50)

if __name__ == "__main__":
    if verify_image_crypto():
        print("\n✅ Image Crypto Tool is properly set up!")
        show_installation_help()
    else:
        print("\n❌ Setup verification failed!")
        sys.exit(1)