/**
 * Event Field Testing Utilities
 * Test and verify that all fields are correctly mapped and saved to Firebase
 */

import { Event } from '../models/Event';
import EventService from '../services/EventService';
import { EventFieldMapping } from './EventFieldMapping';

export class EventFieldTester {
  /**
   * Create a test event with all possible fields
   * @returns {Object} - Test event data
   */
  static createTestEventData() {
    return {
      // Required fields
      name: 'Test Event - Complete Field Mapping',
      address: 'Via Roma 123, Test City, Italy',
      
      // Event details
      date: '25/12/2024',
      city: 'Test City',
      price: '15.50',
      kidprice: '10.00',
      number: '+39 123 456 7890',
      type: 'Laboratori creativi',
      description: '<p>This is a test event to verify all fields are correctly mapped and saved to Firebase Realtime Database.</p><p>It includes HTML formatting to test description handling.</p>',
      
      // Age restrictions
      maxAge: '12',
      minAge: '5',
      
      // Rating
      rating: 5,
      
      // Legacy compatibility
      ageGroup: '5-12 years'
    };
  }

  /**
   * Test event creation with all fields
   * @returns {Promise<Object>} - Test result
   */
  static async testEventCreation() {
    try {
      console.log('🧪 Testing Event Creation with All Fields...');
      
      // Create test event data
      const testData = this.createTestEventData();
      console.log('📝 Test Data:', testData);
      
      // Convert to Event model
      const event = EventFieldMapping.formToEvent(testData);
      console.log('🏗️ Event Model:', event);
      
      // Validate event
      const validation = event.validate();
      if (!validation.isValid) {
        return {
          success: false,
          message: 'Event validation failed',
          errors: validation.errors
        };
      }
      
      // Test Firebase object conversion
      const firebaseData = event.toFirebaseObject();
      console.log('🔥 Firebase Data:', firebaseData);
      
      // Verify all expected fields are present
      const expectedFields = [
        'name', 'address', 'date', 'city', 'price', 'kidprice',
        'number', 'type', 'description', 'image_link1', 'image_link2',
        'image_link3', 'maxAge', 'minAge', 'rating'
      ];
      
      const missingFields = expectedFields.filter(field => 
        !(field in firebaseData)
      );
      
      if (missingFields.length > 0) {
        return {
          success: false,
          message: 'Missing Firebase fields',
          missingFields
        };
      }
      
      // Create event in Firebase (optional - comment out for dry run)
      // const result = await EventService.createEvent(event);
      // console.log('✅ Event Created:', result);
      
      return {
        success: true,
        message: 'All fields correctly mapped',
        testData,
        eventModel: event,
        firebaseData,
        validation
      };
      
    } catch (error) {
      console.error('❌ Test failed:', error);
      return {
        success: false,
        message: 'Test execution failed',
        error: error.message
      };
    }
  }

  /**
   * Test event field mapping consistency
   * @returns {Object} - Mapping test result
   */
  static testFieldMapping() {
    console.log('🧪 Testing Field Mapping Consistency...');
    
    const testData = this.createTestEventData();
    
    // Test form to event conversion
    const event = EventFieldMapping.formToEvent(testData);
    
    // Test event to form conversion
    const formData = EventFieldMapping.eventToForm(event);
    
    // Compare original data with round-trip data
    const fieldComparisons = {};
    const issues = [];
    
    // Check required fields
    if (testData.name !== formData.name) {
      issues.push(`Name mismatch: ${testData.name} !== ${formData.name}`);
    }
    fieldComparisons.name = { original: testData.name, roundTrip: formData.name };
    
    if (testData.address !== formData.address) {
      issues.push(`Address mismatch: ${testData.address} !== ${formData.address}`);
    }
    fieldComparisons.address = { original: testData.address, roundTrip: formData.address };
    
    // Check optional fields
    const optionalFields = ['date', 'city', 'price', 'kidprice', 'number', 'type', 'description', 'maxAge', 'minAge'];
    
    optionalFields.forEach(field => {
      if (testData[field] !== formData[field]) {
        issues.push(`${field} mismatch: ${testData[field]} !== ${formData[field]}`);
      }
      fieldComparisons[field] = { original: testData[field], roundTrip: formData[field] };
    });
    
    return {
      success: issues.length === 0,
      issues,
      fieldComparisons,
      testData,
      event,
      formData
    };
  }

  /**
   * Test Firebase data structure compliance
   * @returns {Object} - Compliance test result
   */
  static testFirebaseCompliance() {
    console.log('🧪 Testing Firebase Data Structure Compliance...');
    
    const testData = this.createTestEventData();
    const event = EventFieldMapping.formToEvent(testData);
    const firebaseData = event.toFirebaseObject();
    
    // Expected Firebase structure from Android app
    const expectedStructure = {
      name: 'string',
      address: 'string',
      date: 'string',
      city: 'string',
      price: 'string',
      kidprice: 'string',
      number: 'string',
      type: 'string',
      description: 'string',
      image_link1: 'string',
      image_link2: 'string',
      image_link3: 'string',
      maxAge: 'string',
      minAge: 'string',
      rating: 'number'
    };
    
    const complianceIssues = [];
    const fieldTypes = {};
    
    // Check each expected field
    Object.keys(expectedStructure).forEach(field => {
      const expectedType = expectedStructure[field];
      const actualValue = firebaseData[field];
      const actualType = typeof actualValue;
      
      fieldTypes[field] = {
        expected: expectedType,
        actual: actualType,
        value: actualValue
      };
      
      if (actualType !== expectedType) {
        complianceIssues.push(`${field}: expected ${expectedType}, got ${actualType}`);
      }
      
      if (actualValue === undefined) {
        complianceIssues.push(`${field}: missing from Firebase data`);
      }
    });
    
    return {
      success: complianceIssues.length === 0,
      complianceIssues,
      fieldTypes,
      firebaseData,
      expectedStructure
    };
  }

  /**
   * Run all tests
   * @returns {Promise<Object>} - Complete test results
   */
  static async runAllTests() {
    console.log('🚀 Running Complete Event Field Mapping Tests...\n');
    
    const results = {
      fieldMapping: this.testFieldMapping(),
      firebaseCompliance: this.testFirebaseCompliance(),
      eventCreation: await this.testEventCreation()
    };
    
    const allPassed = results.fieldMapping.success && 
                     results.firebaseCompliance.success && 
                     results.eventCreation.success;
    
    console.log('\n📊 Test Results Summary:');
    console.log(`Field Mapping: ${results.fieldMapping.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Firebase Compliance: ${results.firebaseCompliance.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Event Creation: ${results.eventCreation.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Overall: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}\n`);
    
    if (!allPassed) {
      console.log('❌ Issues Found:');
      if (!results.fieldMapping.success) {
        console.log('Field Mapping Issues:', results.fieldMapping.issues);
      }
      if (!results.firebaseCompliance.success) {
        console.log('Firebase Compliance Issues:', results.firebaseCompliance.complianceIssues);
      }
      if (!results.eventCreation.success) {
        console.log('Event Creation Issues:', results.eventCreation.message);
      }
    }
    
    return {
      success: allPassed,
      results
    };
  }

  /**
   * Log field mapping documentation
   */
  static logFieldMappingDoc() {
    const doc = EventFieldMapping.getFieldMappingDoc();
    console.log('📚 Event Field Mapping Documentation:');
    console.log(JSON.stringify(doc, null, 2));
  }
}

export default EventFieldTester;
