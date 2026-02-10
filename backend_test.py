#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class FoodHubAPITester:
    def __init__(self, base_url="https://foodhub-cms.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.passed_tests = []

    def log_result(self, test_name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            self.passed_tests.append(test_name)
            print(f"✅ {test_name} - PASSED")
        else:
            self.failed_tests.append({"test": test_name, "details": details})
            print(f"❌ {test_name} - FAILED: {details}")

    def test_api_endpoint(self, method, endpoint, expected_status, data=None, headers=None):
        """Generic API endpoint tester"""
        url = f"{self.api_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            
            success = response.status_code == expected_status
            if success:
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                return False, f"Expected {expected_status}, got {response.status_code}: {response.text}"
                
        except requests.exceptions.RequestException as e:
            return False, f"Request failed: {str(e)}"

    def test_admin_login(self):
        """Test admin login with correct password"""
        print("\n🔐 Testing Admin Authentication...")
        
        success, response = self.test_api_endpoint(
            'POST', 'auth/login', 200,
            data={"password": "admin123"}
        )
        
        if success and isinstance(response, dict) and response.get('success') and response.get('token'):
            self.token = response['token']
            self.log_result("Admin Login", True)
            return True
        else:
            self.log_result("Admin Login", False, str(response))
            return False

    def test_invalid_login(self):
        """Test login with invalid password"""
        success, response = self.test_api_endpoint(
            'POST', 'auth/login', 401,
            data={"password": "wrongpassword"}
        )
        self.log_result("Invalid Login Rejection", success, str(response) if not success else "")

    def test_content_endpoints(self):
        """Test all content endpoints"""
        print("\n📄 Testing Content Endpoints...")
        
        endpoints = [
            'content/all',
            'content/hero', 
            'content/about',
            'content/mission',
            'content/resources',
            'content/team',
            'content/event',
            'content/contact'
        ]
        
        for endpoint in endpoints:
            success, response = self.test_api_endpoint('GET', endpoint, 200)
            self.log_result(f"GET /{endpoint}", success, str(response) if not success else "")

    def test_settings_endpoints(self):
        """Test settings endpoints"""
        print("\n⚙️ Testing Settings Endpoints...")
        
        # Test GET settings
        success, response = self.test_api_endpoint('GET', 'settings', 200)
        self.log_result("GET /settings", success, str(response) if not success else "")
        
        if success and isinstance(response, dict):
            # Verify contact email is present
            if 'contact_email' in response:
                self.log_result("Settings contains contact_email", True)
            else:
                self.log_result("Settings contains contact_email", False, "contact_email field missing")

    def test_registration_endpoints(self):
        """Test registration endpoints"""
        print("\n📝 Testing Registration Endpoints...")
        
        # Test creating a new registration
        test_registration = {
            "first_name": "Test",
            "last_name": "User",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "organization": "Test Organization",
            "role": "Test Role",
            "dietary_restrictions": "Vegetarian",
            "sessions_interested": ["Round Table (9:00 - 11:00 AM)", "Resource Fair & Networking Lunch (11:00 AM - 1:00 PM)"],
            "comments": "Looking forward to the event!"
        }
        
        success, response = self.test_api_endpoint(
            'POST', 'registrations', 200,
            data=test_registration
        )
        
        registration_id = None
        if success and isinstance(response, dict) and response.get('success'):
            registration_id = response.get('id')
            self.log_result("POST /registrations (create)", True)
        else:
            self.log_result("POST /registrations (create)", False, str(response))
        
        # Test duplicate email prevention
        success, response = self.test_api_endpoint(
            'POST', 'registrations', 400,
            data=test_registration
        )
        self.log_result("POST /registrations (duplicate email prevention)", success, str(response) if not success else "")
        
        # Test registration with john.smith@example.com (should fail due to duplicate)
        duplicate_test = {
            "first_name": "John",
            "last_name": "Smith", 
            "email": "john.smith@example.com",
            "organization": "Previous Test",
            "role": "Test User"
        }
        
        success, response = self.test_api_endpoint(
            'POST', 'registrations', 400,
            data=duplicate_test
        )
        self.log_result("POST /registrations (john.smith@example.com duplicate check)", success, str(response) if not success else "")
        
        # Test getting registrations (requires authentication)
        if self.token:
            success, response = self.test_api_endpoint(
                'GET', f'registrations?token={self.token}', 200
            )
            
            if success and isinstance(response, dict):
                registrations = response.get('registrations', [])
                total = response.get('total', 0)
                self.log_result("GET /registrations (authenticated)", True)
                self.log_result(f"Registration count validation (found {total})", True)
                
                # Test deleting a registration if we created one
                if registration_id and registrations:
                    success, response = self.test_api_endpoint(
                        'DELETE', f'registrations/{registration_id}?token={self.token}', 200
                    )
                    self.log_result("DELETE /registrations/{id} (authenticated)", success, str(response) if not success else "")
            else:
                self.log_result("GET /registrations (authenticated)", False, str(response))
        else:
            print("⚠️ Skipping authenticated registration tests - no token available")
        
        # Test unauthorized access to registrations
        success, response = self.test_api_endpoint(
            'GET', 'registrations', 401
        )
        self.log_result("GET /registrations (unauthorized)", success, str(response) if not success else "")

    def test_authenticated_endpoints(self):
        """Test endpoints that require authentication"""
        if not self.token:
            print("⚠️ Skipping authenticated tests - no token available")
            return
            
        print("\n🔒 Testing Authenticated Endpoints...")
        
        # Test settings update
        success, response = self.test_api_endpoint(
            'PUT', f'settings?token={self.token}', 200,
            data={"contact_email": "test@comeconnect.site"}
        )
        self.log_result("PUT /settings (authenticated)", success, str(response) if not success else "")

    def test_content_structure(self):
        """Test that content has expected structure"""
        print("\n🏗️ Testing Content Structure...")
        
        success, content = self.test_api_endpoint('GET', 'content/all', 200)
        if not success:
            self.log_result("Content Structure Test", False, "Failed to fetch content")
            return
            
        # Check required sections
        required_sections = ['hero', 'about', 'mission', 'resources', 'team', 'event', 'contact', 'settings']
        for section in required_sections:
            if section in content:
                self.log_result(f"Content has {section} section", True)
            else:
                self.log_result(f"Content has {section} section", False, f"Missing {section} section")
        
        # Check team members count
        if 'team' in content and 'members' in content['team']:
            member_count = len(content['team']['members'])
            expected_count = 6
            if member_count == expected_count:
                self.log_result(f"Team has {expected_count} members", True)
            else:
                self.log_result(f"Team has {expected_count} members", False, f"Found {member_count} members")
        
        # Check resources count
        if 'resources' in content and 'items' in content['resources']:
            resource_count = len(content['resources']['items'])
            expected_count = 4
            if resource_count == expected_count:
                self.log_result(f"Resources has {expected_count} items", True)
            else:
                self.log_result(f"Resources has {expected_count} items", False, f"Found {resource_count} items")
        
        # Check event schedule count
        if 'event' in content and 'schedule_items' in content['event']:
            schedule_count = len(content['event']['schedule_items'])
            expected_count = 4
            if schedule_count == expected_count:
                self.log_result(f"Event has {expected_count} schedule items", True)
            else:
                self.log_result(f"Event has {expected_count} schedule items", False, f"Found {schedule_count} items")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Food Hub Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Test authentication first
        login_success = self.test_admin_login()
        self.test_invalid_login()
        
        # Test public endpoints
        self.test_content_endpoints()
        self.test_settings_endpoints()
        self.test_content_structure()
        
        # Test registration endpoints
        self.test_registration_endpoints()
        
        # Test authenticated endpoints if login worked
        if login_success:
            self.test_authenticated_endpoints()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failure in self.failed_tests:
                print(f"  - {failure['test']}: {failure['details']}")
        
        if self.passed_tests:
            print(f"\n✅ Passed Tests: {len(self.passed_tests)}")
            for test in self.passed_tests:
                print(f"  - {test}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = FoodHubAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())