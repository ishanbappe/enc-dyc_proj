#!/usr/bin/env python3
"""
Test script for image_crypto.py
Creates a test image and tests encryption/decryption functionality.
"""

import os
import sys
from PIL import Image
import numpy as np
from image_crypto import ImageCrypto

def create_test_image(filename="test_image.png", size=(100, 100)):
    """Create a simple test image with patterns."""
    # Create a test image with RGB pattern
    img_array = np.zeros((size[1], size[0], 3), dtype=np.uint8)
    
    # Add some patterns
    for y in range(size[1]):
        for x in range(size[0]):
            img_array[y, x] = [
                (x * 255) // size[0],      # Red gradient
                (y * 255) // size[1],      # Green gradient
                ((x + y) * 255) // (size[0] + size[1])  # Blue diagonal
            ]
    
    # Save the image
    img = Image.fromarray(img_array, 'RGB')
    img.save(filename)
    print(f"Created test image: {filename}")
    return filename

def test_encryption_decryption():
    """Test the encryption and decryption process."""
    crypto = ImageCrypto()
    test_password = "test_password_123"
    
    # Create test image
    test_image = create_test_image()
    encrypted_image = "test_image.png.enc"
    decrypted_image = "test_image_decrypted.png"
    
    try:
        # Test encryption
        print("Testing encryption...")
        if crypto.encrypt_image(test_image, encrypted_image, test_password):
            print("✓ Encryption successful")
        else:
            print("✗ Encryption failed")
            return False
        
        # Test decryption
        print("Testing decryption...")
        if crypto.decrypt_image(encrypted_image, decrypted_image, test_password):
            print("✓ Decryption successful")
        else:
            print("✗ Decryption failed")
            return False
        
        # Verify files are identical
        with open(test_image, 'rb') as f1, open(decrypted_image, 'rb') as f2:
            original = f1.read()
            decrypted = f2.read()
            
        if original == decrypted:
            print("✓ Original and decrypted files are identical")
        else:
            print("✗ Files are different!")
            return False
            
        # Test with wrong password
        print("Testing wrong password...")
        wrong_decrypted = "test_image_wrong.png"
        if not crypto.decrypt_image(encrypted_image, wrong_decrypted, "wrong_password"):
            print("✓ Wrong password correctly rejected")
        else:
            print("✗ Wrong password was accepted!")
            return False
            
        return True
        
    finally:
        # Clean up test files
        for file in [test_image, encrypted_image, decrypted_image, wrong_decrypted]:
            if os.path.exists(file):
                os.remove(file)
                print(f"Cleaned up: {file}")

if __name__ == "__main__":
    print("Testing Image Crypto Tool...")
    if test_encryption_decryption():
        print("\n✓ All tests passed!")
    else:
        print("\n✗ Some tests failed!")
        sys.exit(1)