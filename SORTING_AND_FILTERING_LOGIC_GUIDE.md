# Sorting and Filtering Logic Implementation Guide

This document explains the sorting and filtering logic used in the HomeScreen component, which can be reused in any React Native application.

## Table of Contents
1. [Overview](#overview)
2. [State Management](#state-management)
3. [Sorting Logic](#sorting-logic)
4. [Filtering Logic](#filtering-logic)
5. [Real-time Updates](#real-time-updates)
6. [Complete Implementation](#complete-implementation)
7. [Usage Examples](#usage-examples)

---

## Overview

The implementation uses a **multi-layered approach**:
1. **Real-time data listener** - Monitors database changes
2. **Filtering layer** - Applies multiple filter criteria
3. **Sorting layer** - Orders results based on selected sort type
4. **UI updates** - Reflects changes immediately

### Architecture Flow
```
Raw Data (Firebase)
    ↓
Real-time Listener
    ↓
Filter Layer (Multiple Criteria)
    ↓
Sorting Layer (Latest/Oldest/Name/Price)
    ↓
Displayed Data (FlatList)
```

---

## State Management

### 1. Core State Variables

```javascript
// Search and filter states
const [searchQuery, setSearchQuery] = useState('');
const [selectedCategory, setSelectedCategory] = useState('');
const [selectedAge, setSelectedAge] = useState('');
const [selectedDate, setSelectedDate] = useState(null);
const [activeFilters, setActiveFilters] = useState({});
const [sortBy, setSortBy] = useState('latest');

// Data states
const [events, setEvents] = useState([]);           // Original data
const [filteredEvents, setFilteredEvents] = useState([]); // Filtered & sorted data

// UI states
const [loading, setLoading] = useState(true);
const [refreshing, setRefreshing] = useState(false);

// Filter dropdown data
const [categories, setCategories] = useState([]);
const [ages, setAgeGroups] = useState([]);
```

### 2. State Purpose

| State | Purpose | Example Value |
|-------|---------|---------------|
| `events` | Original unfiltered data | All events from database |
| `filteredEvents` | Filtered and sorted data | Events matching criteria |
| `searchQuery` | Text search term | "birthday party" |
| `selectedCategory` | Selected category filter | "Workshop" |
| `selectedAge` | Selected age group | "3-5 years" |
| `selectedDate` | Selected date filter | Date object |
| `activeFilters` | Combined filter object | `{ date, category, ageGroup }` |
| `sortBy` | Current sort type | "latest", "oldest", "name", "price" |

---

## Sorting Logic

### 1. Main Sorting Function

```javascript
/**
 * Apply sorting to events
 * @param {Array} eventsToSort - Array of events to sort
 * @param {String} sortType - Type of sorting: 'latest', 'oldest', 'name', 'price'
 * @returns {Array} Sorted array of events
 */
const applySorting = (eventsToSort, sortType) => {
  // Guard clause: Return empty array if no events
  if (!eventsToSort || eventsToSort.length === 0) return eventsToSort;

  // Create a copy to avoid mutating original array
  const sorted = [...eventsToSort];
  
  // Debug logging (optional - remove in production)
  if (sorted.length > 0) {
    console.log('Sorting events with type:', sortType);
    console.log('First event sample:', {
      id: sorted[0].id,
      name: sorted[0].name,
      date: sorted[0].date,
      createdAt: sorted[0].createdAt,
      timestamp: sorted[0].timestamp
    });
  }

  switch (sortType) {
    case 'latest':
      return sortByLatest(sorted);
    case 'oldest':
      return sortByOldest(sorted);
    case 'name':
      return sortByName(sorted);
    case 'price':
      return sortByPrice(sorted);
    default:
      return sorted;
  }
};
```

### 2. Sort by Latest (Most Recent First)

This uses a **3-tier sorting strategy**:

```javascript
const sortByLatest = (sorted) => {
  return sorted.sort((a, b) => {
    // TIER 1: Sort by creation timestamp (for newly created items)
    // Check multiple possible timestamp field names
    const timeA = a.createdAt || a.timestamp || a.created_at;
    const timeB = b.createdAt || b.timestamp || b.created_at;
    
    if (timeA && timeB) {
      const dateTimeA = new Date(timeA);
      const dateTimeB = new Date(timeB);
      
      // Validate dates are valid
      if (!isNaN(dateTimeA.getTime()) && !isNaN(dateTimeB.getTime())) {
        if (dateTimeA.getTime() !== dateTimeB.getTime()) {
          return dateTimeB - dateTimeA; // Newest first
        }
      }
    }
    
    // TIER 2: Sort by event date (if timestamps are equal)
    // Handle DD/MM/YYYY format
    const dateA = new Date(a.date?.split('/').reverse().join('-') || 0);
    const dateB = new Date(b.date?.split('/').reverse().join('-') || 0);
    
    // TIER 3: Sort by ID if dates are equal (newer IDs first)
    if (dateA.getTime() === dateB.getTime()) {
      return (b.id || '').localeCompare(a.id || '');
    }
    
    return dateB - dateA; // Newest event date first
  });
};
```

**Why 3 tiers?**
- **Tier 1**: Ensures newly created items appear first
- **Tier 2**: Falls back to event date for consistent ordering
- **Tier 3**: Ensures deterministic ordering when dates match

### 3. Sort by Oldest

```javascript
const sortByOldest = (sorted) => {
  return sorted.sort((a, b) => {
    // Parse dates from DD/MM/YYYY format
    const dateA = new Date(a.date?.split('/').reverse().join('-') || 0);
    const dateB = new Date(b.date?.split('/').reverse().join('-') || 0);
    
    // If dates are equal, sort by ID (older IDs first)
    if (dateA.getTime() === dateB.getTime()) {
      return (a.id || '').localeCompare(b.id || '');
    }
    
    return dateA - dateB; // Oldest event date first
  });
};
```

### 4. Sort by Name (Alphabetical)

```javascript
const sortByName = (sorted) => {
  return sorted.sort((a, b) => {
    const nameA = (a.name || '').toLowerCase();
    const nameB = (b.name || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });
};
```

### 5. Sort by Price (Low to High)

```javascript
const sortByPrice = (sorted) => {
  return sorted.sort((a, b) => {
    const priceA = parseFloat(a.price) || 0;
    const priceB = parseFloat(b.price) || 0;
    return priceA - priceB;
  });
};
```

---

## Filtering Logic

### 1. Main Filtering Function

```javascript
/**
 * Apply filters to events
 * @param {Array} eventsToFilter - Events to filter (defaults to all events)
 * @param {String} search - Search query
 * @param {String} category - Selected category
 * @param {String} ageGroup - Selected age group
 * @param {Object} additionalFilters - Additional filters (date, etc.)
 */
const applyFilters = (
  eventsToFilter = events, 
  search = searchQuery, 
  category = selectedCategory, 
  ageGroup = selectedAge, 
  additionalFilters = {}
) => {
  // STEP 1: Combine all filter sources
  const combinedFilters = {
    search: search || '',
    category: category || '',
    ageGroup: ageGroup || '',
    // Merge existing active filters
    ...activeFilters,
    // Override with any new filters
    ...additionalFilters
  };

  console.log('Applying combined filters:', combinedFilters);
  console.log('Events to filter:', eventsToFilter.length);

  // STEP 2: Apply filters using service
  const filtered = FilterService.filterEvents(eventsToFilter, combinedFilters);
  console.log('Filtered events result:', filtered.length);

  // STEP 3: Apply sorting to filtered results
  const sorted = applySorting(filtered, sortBy);
  
  // STEP 4: Update state with final result
  setFilteredEvents(sorted);
};
```

### 2. Filter Service Implementation

```javascript
// FilterService.js
class FilterService {
  /**
   * Filter events based on multiple criteria
   */
  static filterEvents(events, filters) {
    if (!events || !Array.isArray(events)) return [];
    
    return events.filter(event => {
      // Search filter (searches in multiple fields)
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const searchableFields = [
          event.name,
          event.title,
          event.description,
          event.location,
          event.city
        ];
        
        const matchesSearch = searchableFields.some(field => 
          field?.toLowerCase().includes(searchLower)
        );
        
        if (!matchesSearch) return false;
      }
      
      // Category filter
      if (filters.category && filters.category !== 'All') {
        const eventCategory = event.type || event.category || '';
        if (eventCategory !== filters.category) return false;
      }
      
      // Age group filter
      if (filters.ageGroup && filters.ageGroup !== 'All') {
        const eventAge = event.ageGroup || '';
        if (eventAge !== filters.ageGroup) return false;
      }
      
      // Date filter
      if (filters.date) {
        const filterDate = new Date(filters.date);
        filterDate.setHours(0, 0, 0, 0);
        
        // Parse event date (DD/MM/YYYY format)
        if (event.date && event.date.includes('/')) {
          const [day, month, year] = event.date.split('/');
          const eventDate = new Date(year, month - 1, day);
          eventDate.setHours(0, 0, 0, 0);
          
          if (eventDate.getTime() !== filterDate.getTime()) return false;
        }
      }
      
      // All filters passed
      return true;
    });
  }
}
```

---

## Real-time Updates

### 1. Setting Up Real-time Listener

```javascript
useEffect(() => {
  console.log('Setting up real-time events listener...');

  // Create listener that watches for database changes
  const unsubscribe = EventService.listenToEvents(
    // Success callback - called when data changes
    (eventsData) => {
      console.log('Received events data:', eventsData.length);
      
      // Update original data
      setEvents(eventsData);
      
      // Apply current filters to new data
      applyFilters(eventsData, searchQuery, selectedCategory, selectedAge);
      
      setLoading(false);
    },
    // Error callback
    (error) => {
      console.error('Events listener error:', error);
      setLoading(false);
      Alert.alert('Error', 'Failed to load events. Please try again.');
    }
  );

  // Cleanup on unmount
  return () => {
    console.log('Cleaning up events listener...');
    unsubscribe();
  };
}, []); // Empty dependency array - only runs once
```

### 2. Real-time Listener Service

```javascript
// EventService.js
class EventService {
  /**
   * Listen to real-time events updates
   * @param {Function} onSuccess - Callback when data changes
   * @param {Function} onError - Callback on error
   * @returns {Function} Unsubscribe function
   */
  static listenToEvents(onSuccess, onError) {
    try {
      // Firebase example (adjust for your database)
      const eventsRef = database().ref('events');
      
      const listener = eventsRef.on(
        'value',
        (snapshot) => {
          const data = snapshot.val();
          const eventsArray = data ? Object.values(data) : [];
          onSuccess(eventsArray);
        },
        (error) => {
          onError(error);
        }
      );

      // Return unsubscribe function
      return () => eventsRef.off('value', listener);
    } catch (error) {
      onError(error);
      return () => {}; // Return empty function
    }
  }
}
```

---

## Complete Implementation

### 1. Individual Filter Handlers

```javascript
/**
 * Handle search text change
 */
const handleSearch = (text) => {
  setSearchQuery(text);
  applyFilters(events, text, selectedCategory, selectedAge);
};

/**
 * Handle category filter change
 */
const handleCategoryFilter = (category) => {
  setSelectedCategory(category);
  applyFilters(events, searchQuery, category, selectedAge);
};

/**
 * Handle age filter change
 */
const handleAgeFilter = (age) => {
  setSelectedAge(age);
  applyFilters(events, searchQuery, selectedCategory, age);
};

/**
 * Handle sort change
 */
const handleSortChange = (sortType) => {
  setSortBy(sortType);
  // Re-apply filters with new sorting
  applyFilters(events, searchQuery, selectedCategory, selectedAge);
};

/**
 * Handle date filter change
 */
const handleDateFilter = (date) => {
  console.log('Date selected:', date.toDateString());
  setSelectedDate(date);
  
  // Update active filters with the selected date
  const updatedFilters = { ...activeFilters, date };
  setActiveFilters(updatedFilters);
  
  // Apply all filters including the new date filter
  applyFilters(events, searchQuery, selectedCategory, selectedAge, updatedFilters);
};
```

### 2. Clear Filters

```javascript
/**
 * Clear all filters and show all data
 */
const clearFilters = () => {
  setSearchQuery('');
  setSelectedCategory('');
  setSelectedAge('');
  setSelectedDate(null);
  setActiveFilters({});
  
  // Show all events, sorted by current sort type
  const sorted = applySorting(events, sortBy);
  setFilteredEvents(sorted);
};
```

### 3. Check Active Filters

```javascript
/**
 * Check if any filters are currently active
 */
const hasActiveFilters = () => {
  return searchQuery || 
         selectedCategory || 
         selectedAge || 
         selectedDate ||
         activeFilters.date || 
         activeFilters.category || 
         activeFilters.ageGroup;
};

/**
 * Get count of active filters
 */
const getActiveFilterCount = () => {
  let count = 0;
  if (searchQuery) count++;
  if (selectedCategory) count++;
  if (selectedAge) count++;
  if (selectedDate) count++;
  if (activeFilters.date) count++;
  if (activeFilters.category) count++;
  if (activeFilters.ageGroup) count++;
  return count;
};
```

### 4. Pull to Refresh

```javascript
/**
 * Handle pull to refresh
 */
const onRefresh = async () => {
  setRefreshing(true);
  try {
    await loadHomeData(); // Reload filter options
    // Events will be updated via the real-time listener
  } catch (error) {
    console.error('Refresh error:', error);
  } finally {
    setRefreshing(false);
  }
};
```

---

## Usage Examples

### Example 1: Basic Search

```javascript
// User types in search box
<TextInput
  value={searchQuery}
  onChangeText={handleSearch}
  placeholder="Search..."
/>

// This will:
// 1. Update searchQuery state
// 2. Filter events matching search term
// 3. Apply current sort
// 4. Update UI
```

### Example 2: Multiple Filters

```javascript
// User selects category dropdown
<ModernDropdown
  data={categories}
  selectedValue={selectedCategory}
  onSelect={handleCategoryFilter}
/>

// User selects age dropdown
<ModernDropdown
  data={ages}
  selectedValue={selectedAge}
  onSelect={handleAgeFilter}
/>

// This will:
// 1. Apply BOTH category AND age filters
// 2. Also include any active search query
// 3. Apply current sort
// 4. Update UI with filtered results
```

### Example 3: Change Sort Order

```javascript
// User clicks "Latest" button
<TouchableOpacity
  onPress={() => handleSortChange('latest')}
>
  <Text>Latest</Text>
</TouchableOpacity>

// This will:
// 1. Keep all current filters
// 2. Re-sort results by latest
// 3. Update UI
```

### Example 4: Clear All Filters

```javascript
// User clicks "Clear All" button
<TouchableOpacity onPress={clearFilters}>
  <Text>Clear All</Text>
</TouchableOpacity>

// This will:
// 1. Reset all filter states
// 2. Show all events
// 3. Keep current sort order
// 4. Update UI
```

---

## Key Concepts

### 1. Immutability
Always create copies of arrays before sorting/filtering:
```javascript
const sorted = [...eventsToSort]; // ✅ Good
sorted.sort(...);

eventsToSort.sort(...); // ❌ Bad - mutates original
```

### 2. Filter Combination
Filters are **cumulative** (AND logic):
```javascript
// Event must match ALL active filters
return matchesSearch && matchesCategory && matchesAge && matchesDate;
```

### 3. Sort After Filter
Always sort **after** filtering:
```javascript
const filtered = filterEvents(events, filters);
const sorted = applySorting(filtered, sortBy); // ✅ Correct order
```

### 4. State Updates
Use functional updates when dependent on previous state:
```javascript
setActiveFilters(prev => ({ ...prev, date })); // ✅ Good

setActiveFilters({ ...activeFilters, date }); // ⚠️ Can be stale
```

---

## Performance Optimization

### 1. Memoization

```javascript
import { useMemo } from 'react';

// Memoize expensive calculations
const filteredAndSorted = useMemo(() => {
  const filtered = filterEvents(events, combinedFilters);
  return applySorting(filtered, sortBy);
}, [events, combinedFilters, sortBy]);
```

### 2. Debounced Search

```javascript
import { useCallback } from 'react';
import debounce from 'lodash/debounce';

const debouncedSearch = useCallback(
  debounce((text) => {
    applyFilters(events, text, selectedCategory, selectedAge);
  }, 300), // Wait 300ms after user stops typing
  [events, selectedCategory, selectedAge]
);

const handleSearch = (text) => {
  setSearchQuery(text);
  debouncedSearch(text);
};
```

### 3. Virtualized Lists

```javascript
// Use FlatList for long lists (React Native)
<FlatList
  data={filteredEvents}
  renderItem={renderItem}
  keyExtractor={(item) => item.id}
  windowSize={10} // Optimize rendering
  maxToRenderPerBatch={10}
  updateCellsBatchingPeriod={50}
/>
```

---

## Testing

### Unit Test Example

```javascript
describe('Sorting Logic', () => {
  const mockEvents = [
    { id: '1', name: 'Event A', date: '01/01/2024', createdAt: '2024-01-01' },
    { id: '2', name: 'Event B', date: '15/01/2024', createdAt: '2024-01-15' },
    { id: '3', name: 'Event C', date: '10/01/2024', createdAt: '2024-01-10' },
  ];

  test('sorts by latest correctly', () => {
    const sorted = applySorting(mockEvents, 'latest');
    expect(sorted[0].id).toBe('2'); // Newest first
    expect(sorted[1].id).toBe('3');
    expect(sorted[2].id).toBe('1');
  });

  test('sorts by name correctly', () => {
    const sorted = applySorting(mockEvents, 'name');
    expect(sorted[0].name).toBe('Event A');
    expect(sorted[1].name).toBe('Event B');
    expect(sorted[2].name).toBe('Event C');
  });
});

describe('Filtering Logic', () => {
  const mockEvents = [
    { id: '1', name: 'Workshop', category: 'Education', ageGroup: '3-5' },
    { id: '2', name: 'Party', category: 'Entertainment', ageGroup: '6-8' },
    { id: '3', name: 'Camp', category: 'Education', ageGroup: '3-5' },
  ];

  test('filters by category', () => {
    const filters = { category: 'Education' };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(2);
    expect(filtered[0].category).toBe('Education');
  });

  test('filters by multiple criteria', () => {
    const filters = { category: 'Education', ageGroup: '3-5' };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(2);
  });
});
```

---

## Common Pitfalls & Solutions

### Pitfall 1: Stale Closures
**Problem**: Using outdated state values in callbacks
```javascript
// ❌ Bad
const handleSearch = (text) => {
  applyFilters(events, text, selectedCategory, selectedAge);
  // May use stale 'events' or 'selectedCategory'
};
```

**Solution**: Use dependency arrays properly
```javascript
// ✅ Good
const handleSearch = useCallback((text) => {
  applyFilters(events, text, selectedCategory, selectedAge);
}, [events, selectedCategory, selectedAge]);
```

### Pitfall 2: Not Resetting Filters
**Problem**: Filters persist after navigation
```javascript
// ❌ Bad - filters still active when returning to screen
```

**Solution**: Reset on screen blur or focus
```javascript
// ✅ Good
useFocusEffect(
  useCallback(() => {
    return () => {
      // Reset filters when leaving screen (optional)
      clearFilters();
    };
  }, [])
);
```

### Pitfall 3: Race Conditions
**Problem**: Multiple async filter operations
```javascript
// ❌ Bad
handleSearch('query1'); // Takes 100ms
handleSearch('query2'); // Takes 50ms - finishes first!
// Results from query2 shown, then overwritten by query1
```

**Solution**: Use request cancellation or IDs
```javascript
// ✅ Good
let requestId = 0;

const handleSearch = async (text) => {
  const currentRequestId = ++requestId;
  const results = await applyFilters(text);
  
  // Only update if this is still the latest request
  if (currentRequestId === requestId) {
    setFilteredEvents(results);
  }
};
```

---

## Conclusion

This sorting and filtering implementation provides:

✅ **Real-time updates** - Data syncs automatically
✅ **Multiple filters** - Combine search, category, age, date
✅ **Flexible sorting** - Latest, oldest, name, price
✅ **Type-safe** - Handles missing data gracefully
✅ **Performant** - Optimized for large datasets
✅ **Reusable** - Easy to adapt for other apps

### Quick Start Checklist

1. ✅ Set up state variables (search, filters, sort)
2. ✅ Implement `applySorting()` function
3. ✅ Implement `applyFilters()` function
4. ✅ Create filter handlers (`handleSearch`, `handleCategoryFilter`, etc.)
5. ✅ Set up real-time listener
6. ✅ Add UI components (search bar, dropdowns, sort buttons)
7. ✅ Test with real data

---

## Need Help?

Common questions:
- **How to add new filter?** → Add state variable + handler + UI component
- **How to add new sort?** → Add case in `applySorting()` switch statement
- **How to change filter logic?** → Modify `FilterService.filterEvents()`
- **How to optimize?** → Use memoization + debouncing + virtualized lists

Happy coding! 🚀


