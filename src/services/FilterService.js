class FilterService {
  /**
   * Get available event categories
   * @returns {Promise<Object>} Categories result
   */
  static async getCategories() {
    try {
      const categories = [
        'Playgroup',
        'Open Day', 
        'Workshop',
        'Party',
        'Educational'
      ];

      return {
        success: true,
        categories
      };
    } catch (error) {
      console.error('Error getting categories:', error);
      return {
        success: false,
        message: 'Failed to get categories',
        categories: []
      };
    }
  }

  /**
   * Get available cities
   * @returns {Promise<Object>} Cities result
   */
  static async getCities() {
    try {
      const cities = [
        'Catania',
        'Tremestieri Etneo',
        'Palermo',
        'Messina'
      ];

      return {
        success: true,
        cities
      };
    } catch (error) {
      console.error('Error getting cities:', error);
      return {
        success: false,
        message: 'Failed to get cities',
        cities: []
      };
    }
  }

  /**
   * Filter events based on search criteria
   * @param {Array} events - Array of events to filter
   * @param {Object} filters - Filter criteria
   * @returns {Array} Filtered events
   */
  static filterEvents(events, filters) {
    try {
      if (!events || !Array.isArray(events)) {
        console.log('FilterService: No events provided or invalid format');
        return [];
      }

      const { search, category, city, date, ageGroup } = filters;
      console.log('FilterService: Filtering', events.length, 'events with filters:', {
        search: search || 'none',
        category: category || 'none', 
        city: city || 'none',
        date: date ? 'selected' : 'none',
        ageGroup: ageGroup || 'none'
      });

      const filteredEvents = events.filter(event => {
        // Search filter
        if (search && search.trim()) {
          const searchLower = search.toLowerCase();
          const matchesSearch = 
            event.name?.toLowerCase().includes(searchLower) ||
            event.title?.toLowerCase().includes(searchLower) ||
            event.description?.toLowerCase().includes(searchLower) ||
            event.city?.toLowerCase().includes(searchLower) ||
            event.location?.toLowerCase().includes(searchLower) ||
            event.type?.toLowerCase().includes(searchLower) ||
            event.category?.toLowerCase().includes(searchLower);
          
          if (!matchesSearch) return false;
        }

        // Category filter - improved matching
        if (category && category.trim()) {
          const eventCategory = event.type || event.category || '';
          const categoryLower = category.toLowerCase();
          const eventCategoryLower = eventCategory.toLowerCase();
          
          // Exact match or contains match
          if (eventCategoryLower !== categoryLower && !eventCategoryLower.includes(categoryLower)) {
            return false;
          }
        }

        // City filter - improved matching
        if (city && city.trim()) {
          const eventCity = event.city || event.location || '';
          const cityLower = city.toLowerCase();
          const eventCityLower = eventCity.toLowerCase();
          
          // Exact match or contains match
          if (eventCityLower !== cityLower && !eventCityLower.includes(cityLower)) {
            return false;
          }
        }

        // Date filter
        if (date) {
          const filterDate = new Date(date);
          const eventDate = this.parseEventDate(event.date);
          
          if (eventDate) {
            // Compare dates (ignore time)
            const filterDateStr = filterDate.toDateString();
            const eventDateStr = eventDate.toDateString();
            if (filterDateStr !== eventDateStr) return false;
          }
        }

        // Age group filter - improved matching
        if (ageGroup && ageGroup.trim()) {
          const eventAgeGroup = event.ageGroup || '';
          
          // First try exact match
          if (eventAgeGroup === ageGroup) {
            // Continue to next filter (don't return here)
          } else if (eventAgeGroup.toLowerCase().includes(ageGroup.toLowerCase())) {
            // Contains match - continue to next filter
          } else if (!this.matchesAgeGroup(event, ageGroup)) {
            // No match found - filter out this event
            return false;
          }
        }

        return true;
      });

      console.log('FilterService: Filtered result:', filteredEvents.length, 'events');
      return filteredEvents;
    } catch (error) {
      console.error('Error filtering events:', error);
      return events || [];
    }
  }

  /**
   * Parse event date from DD/MM/YYYY format
   * @param {string} dateString - Date string in DD/MM/YYYY format
   * @returns {Date|null} Parsed date or null if invalid
   */
  static parseEventDate(dateString) {
    try {
      if (!dateString) return null;
      
      // Handle DD/MM/YYYY format
      const parts = dateString.split('/');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return isNaN(date.getTime()) ? null : date;
      }
      
      // Fallback to standard Date parsing
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? null : date;
    } catch (error) {
      console.error('Error parsing event date:', error);
      return null;
    }
  }

  /**
   * Check if event matches age group criteria
   * @param {Object} event - Event object
   * @param {string} ageGroup - Age group to match
   * @returns {boolean} Whether event matches age group
   */
  static matchesAgeGroup(event, ageGroup) {
    try {
      const minAge = parseInt(event.minAge);
      const maxAge = parseInt(event.maxAge);
      
      if (isNaN(minAge) || isNaN(maxAge)) {
        return false;
      }

      // Define age group ranges
      const ageRanges = {
        'All Ages': { min: 0, max: 99 },
        '0-3 years': { min: 0, max: 3 },
        '3-6 years': { min: 3, max: 6 },
        '6-12 years': { min: 6, max: 12 },
        '12+ years': { min: 12, max: 99 },
        'Adults only': { min: 18, max: 99 }
      };

      const targetRange = ageRanges[ageGroup];
      if (!targetRange) return false;

      // Check if event age range overlaps with target age group
      return !(maxAge < targetRange.min || minAge > targetRange.max);
    } catch (error) {
      console.error('Error matching age group:', error);
      return false;
    }
  }

  /**
   * Sort events by different criteria
   * @param {Array} events - Array of events to sort
   * @param {string} sortBy - Sort criteria (date, name, city, etc.)
   * @param {string} order - Sort order (asc, desc)
   * @returns {Array} Sorted events
   */
  static sortEvents(events, sortBy = 'date', order = 'asc') {
    try {
      if (!events || !Array.isArray(events)) {
        return [];
      }

      const sortedEvents = [...events];

      sortedEvents.sort((a, b) => {
        let aValue, bValue;

        switch (sortBy) {
          case 'name':
            aValue = a.name?.toLowerCase() || '';
            bValue = b.name?.toLowerCase() || '';
            break;
          case 'city':
            aValue = a.city?.toLowerCase() || '';
            bValue = b.city?.toLowerCase() || '';
            break;
          case 'price':
            aValue = parseFloat(a.price) || 0;
            bValue = parseFloat(b.price) || 0;
            break;
          case 'date':
          default:
            aValue = new Date(a.date || 0);
            bValue = new Date(b.date || 0);
            break;
        }

        if (aValue < bValue) return order === 'asc' ? -1 : 1;
        if (aValue > bValue) return order === 'asc' ? 1 : -1;
        return 0;
      });

      return sortedEvents;
    } catch (error) {
      console.error('Error sorting events:', error);
      return events || [];
    }
  }
}

export default FilterService;