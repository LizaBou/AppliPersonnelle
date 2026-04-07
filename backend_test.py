#!/usr/bin/env python3
"""
CV Generator Backend API Test Suite
Tests all backend endpoints with provided test credentials
"""

import requests
import json
import sys
from datetime import datetime

# Test configuration
BASE_URL = "https://job-profile-pro-3.preview.emergentagent.com"
SESSION_TOKEN = "test_session_1775145442571"
PROFILE_ID = "bed6dcc6-caf5-4023-9fe8-a2aec0784466"

# Headers for authenticated requests
AUTH_HEADERS = {
    "Authorization": f"Bearer {SESSION_TOKEN}",
    "Content-Type": "application/json"
}

def log_test(test_name, success, details=""):
    """Log test results"""
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} {test_name}")
    if details:
        print(f"   {details}")
    print()

def test_health_endpoint():
    """Test GET /api/health"""
    try:
        response = requests.get(f"{BASE_URL}/api/health", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("status") == "healthy":
                log_test("Health Check", True, f"Response: {data}")
                return True
            else:
                log_test("Health Check", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("Health Check", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Health Check", False, f"Exception: {str(e)}")
        return False

def test_auth_me():
    """Test GET /api/auth/me with Bearer token"""
    try:
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=AUTH_HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if "user_id" in data and "email" in data:
                log_test("Auth Me", True, f"User ID: {data.get('user_id')}, Email: {data.get('email')}")
                return True
            else:
                log_test("Auth Me", False, f"Missing user data: {data}")
                return False
        else:
            log_test("Auth Me", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Auth Me", False, f"Exception: {str(e)}")
        return False

def test_cv_profile():
    """Test GET /api/cv/profile with Bearer token"""
    try:
        response = requests.get(f"{BASE_URL}/api/cv/profile", headers=AUTH_HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if "profile" in data:
                profile = data["profile"]
                if profile is None:
                    log_test("CV Profile", True, "No profile found (expected for new user)")
                else:
                    log_test("CV Profile", True, f"Profile ID: {profile.get('profile_id')}")
                return True
            else:
                log_test("CV Profile", False, f"Missing profile key: {data}")
                return False
        else:
            log_test("CV Profile", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("CV Profile", False, f"Exception: {str(e)}")
        return False

def test_cv_templates():
    """Test GET /api/cv/templates with Bearer token"""
    try:
        response = requests.get(f"{BASE_URL}/api/cv/templates", headers=AUTH_HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if "templates" in data:
                templates = data["templates"]
                if len(templates) == 4:
                    template_names = [t.get("name") for t in templates]
                    log_test("CV Templates", True, f"Found 4 templates: {template_names}")
                    return True
                else:
                    log_test("CV Templates", False, f"Expected 4 templates, got {len(templates)}")
                    return False
            else:
                log_test("CV Templates", False, f"Missing templates key: {data}")
                return False
        else:
            log_test("CV Templates", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("CV Templates", False, f"Exception: {str(e)}")
        return False

def test_ai_improve_description():
    """Test POST /api/ai/improve-description with Bearer token"""
    try:
        payload = {
            "text": "I worked at a company and did some tasks",
            "context": "experience",
            "language": "en"
        }
        
        response = requests.post(
            f"{BASE_URL}/api/ai/improve-description", 
            headers=AUTH_HEADERS, 
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and "improved_text" in data:
                improved_text = data["improved_text"]
                log_test("AI Improve Description", True, f"Improved text length: {len(improved_text)} chars")
                return True
            else:
                log_test("AI Improve Description", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("AI Improve Description", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("AI Improve Description", False, f"Exception: {str(e)}")
        return False

def test_cover_letters():
    """Test GET /api/cover-letters with Bearer token"""
    try:
        response = requests.get(f"{BASE_URL}/api/cover-letters", headers=AUTH_HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if "letters" in data:
                letters = data["letters"]
                log_test("Cover Letters", True, f"Found {len(letters)} cover letters")
                return True
            else:
                log_test("Cover Letters", False, f"Missing letters key: {data}")
                return False
        else:
            log_test("Cover Letters", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Cover Letters", False, f"Exception: {str(e)}")
        return False

def test_update_language():
    """Test PUT /api/user/language?language=en with Bearer token"""
    try:
        response = requests.put(
            f"{BASE_URL}/api/user/language?language=en", 
            headers=AUTH_HEADERS,
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and data.get("language") == "en":
                log_test("Update Language", True, f"Language updated to: {data.get('language')}")
                return True
            else:
                log_test("Update Language", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("Update Language", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Update Language", False, f"Exception: {str(e)}")
        return False

def test_toggle_premium():
    """Test PUT /api/user/premium with Bearer token"""
    try:
        response = requests.put(f"{BASE_URL}/api/user/premium", headers=AUTH_HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success") and "is_premium" in data:
                premium_status = data.get("is_premium")
                log_test("Toggle Premium", True, f"Premium status: {premium_status}")
                return True
            else:
                log_test("Toggle Premium", False, f"Unexpected response: {data}")
                return False
        else:
            log_test("Toggle Premium", False, f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Toggle Premium", False, f"Exception: {str(e)}")
        return False

def main():
    """Run all backend tests"""
    print("=" * 60)
    print("CV GENERATOR BACKEND API TEST SUITE")
    print("=" * 60)
    print(f"Base URL: {BASE_URL}")
    print(f"Session Token: {SESSION_TOKEN}")
    print(f"Test Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)
    print()
    
    # Run all tests
    tests = [
        ("Health Check", test_health_endpoint),
        ("Auth Me", test_auth_me),
        ("CV Profile", test_cv_profile),
        ("CV Templates", test_cv_templates),
        ("AI Improve Description", test_ai_improve_description),
        ("Cover Letters", test_cover_letters),
        ("Update Language", test_update_language),
        ("Toggle Premium", test_toggle_premium),
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        if test_func():
            passed += 1
    
    print("=" * 60)
    print(f"TEST SUMMARY: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 ALL TESTS PASSED!")
        return 0
    else:
        print(f"⚠️  {total - passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())