# Complete Sorting and Filtering Implementation Guide
## With UI Layout & Positioning

This comprehensive guide covers both the **logic implementation** and **UI positioning** for a complete sorting and filtering system that you can reuse in any app.

---

## 📑 Table of Contents

1. [UI Layout & Positioning](#ui-layout--positioning)
2. [Component Structure](#component-structure)
3. [Logic Implementation](#logic-implementation)
4. [State Management](#state-management)
5. [Sorting Algorithms](#sorting-algorithms)
6. [Filtering Logic](#filtering-logic)
7. [Real-time Updates](#real-time-updates)
8. [Complete Code Examples](#complete-code-examples)
9. [Styling & Responsiveness](#styling--responsiveness)
10. [Testing](#testing)

---

## 🎨 UI Layout & Positioning

### **Visual Structure Overview**

```
┌─────────────────────────────────────────────────┐
│  HEADER SECTION (Kids.png Background)          │
│  ┌───────────────────────────────────────────┐ │
│  │  👤 User Profile                    🌐 EN  │ │
│  │  Hello, ADMIN                              │ │
│  │                                            │ │
│  │  🔍 [Search Bar.........................]  │ │
│  └───────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────┐
│  FILTERS SECTION (White Background)            │
│  ┌──────────────────┐  ┌──────────────────┐   │
│  │ Category ▼       │  │ Age Group ▼      │   │ Row 1
│  └──────────────────┘  └──────────────────┘   │
│  ┌────────────────────────────────────────┐   │
│  │ Date ▼                                  │   │ Row 2
│  └────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────┐
│  SORT SECTION (White Background)                │
│  Sort by: [ Latest ] [ Oldest ]                 │
└─────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────┐
│  EVENTS LIST HEADER                             │
│  296 events found              [Clear All]      │
└─────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────┐
│  EVENTS LIST (Scrollable FlatList)              │
│  ┌──────────────────────────────────────────┐  │
│  │  [Event Card 1]                          │  │
│  └──────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────┐  │
│  │  [Event Card 2]                          │  │
│  └──────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────┐  │
│  │  [Event Card 3]                          │  │
│  └──────────────────────────────────────────┘  │
│  ...                                            │
└─────────────────────────────────────────────────┘
```

### **Screen Sections Breakdown**

#### **Section 1: Header (Fixed at Top)**
- **Position**: Top of screen, fixed
- **Height**: 25-30% of screen height (responsive)
- **Background**: Kids.png image with dark overlay
- **Z-Index**: 1 (above main content)
- **Components**:
  - User profile (top-left)
  - Language switcher (top-right)
  - Search bar (bottom of header)

#### **Section 2: Filters Container**
- **Position**: Below header, scrollable with content
- **Background**: White with subtle borders
- **Padding**: Horizontal and vertical spacing
- **Layout**: 
  - Row 1: Category + Age Group (side by side)
  - Row 2: Date filter (full width, centered)

#### **Section 3: Sort Buttons**
- **Position**: Below filters
- **Background**: White with bottom border
- **Layout**: Horizontal row with label + buttons

#### **Section 4: Events List**
- **Position**: Fills remaining space
- **Scrollable**: Yes (FlatList)
- **Components**: Event cards + empty state

---

## 🏗️ Component Structure

### **Main Screen Structure**

```javascript
<View style={styles.container}>                     // Full screen container
  <StatusBar />                                     // Status bar config
  
  {/* SECTION 1: HEADER */}
  <View style={styles.headerBackground}>            // Header wrapper
    <ImageBackground source={kids}>                 // Background image
      <View style={styles.headerOverlay} />         // Dark overlay
      
      <View style={styles.header}>                  // Header content
        {/* User Section */}
        <View style={styles.userSection}>
          <View style={styles.userInfo}>
            <Text style={styles.greeting}>Hello,</Text>
            <Text style={styles.userName}>ADMIN</Text>
          </View>
          <View style={styles.profileRow}>
            <TouchableOpacity>                      // Profile avatar
              <Image style={styles.avatar} />
            </TouchableOpacity>
            <InlineLanguageButton />                // Language switcher
          </View>
        </View>
        
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Image source={searchIcon} />
            <TextInput 
              placeholder="Search..."
              value={searchQuery}
              onChangeText={handleSearch}
            />
            {searchQuery && (
              <TouchableOpacity onPress={clearSearch}>
                <Image source={closeIcon} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </ImageBackground>
  </View>
  
  {/* SECTION 2: MAIN CONTENT */}
  <View style={styles.mainContent}>                // Scrollable content
    
    {/* Filters Section */}
    <View style={styles.filtersContainer}>
      {/* First Row: Category + Age */}
      <View style={styles.filterRow}>
        <View style={styles.filterItem}>
          <ModernDropdown 
            data={categories}
            selectedValue={selectedCategory}
            onSelect={handleCategoryFilter}
            placeholder="Category"
          />
        </View>
        <View style={styles.filterItem}>
          <ModernDropdown 
            data={ages}
            selectedValue={selectedAge}
            onSelect={handleAgeFilter}
            placeholder="Age Group"
          />
        </View>
      </View>
      
      {/* Second Row: Date Filter */}
      <View style={styles.dateFilterRow}>
        <View style={styles.dateFilterItem}>
          <TouchableOpacity 
            style={styles.dropdown}
            onPress={openDatePicker}
          >
            <Text>{formatDate(selectedDate)}</Text>
            <Image source={arrowIcon} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
    
    {/* Sort Section */}
    <View style={styles.sortFilterContainer}>
      <View style={styles.sortFilterRow}>
        <Text style={styles.sortFilterLabel}>Sort by :</Text>
        <View style={styles.sortFilterButtons}>
          <TouchableOpacity 
            style={[styles.sortFilterButton, 
                    sortBy === 'latest' && styles.sortFilterButtonActive]}
            onPress={() => handleSortChange('latest')}
          >
            <Text>Latest</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.sortFilterButton,
                    sortBy === 'oldest' && styles.sortFilterButtonActive]}
            onPress={() => handleSortChange('oldest')}
          >
            <Text>Oldest</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
    
    {/* Events List */}
    <View style={styles.eventsContainer}>
      <View style={styles.eventsHeader}>
        <Text style={styles.eventsTitle}>
          {filteredEvents.length} events found
        </Text>
        {hasActiveFilters() && (
          <TouchableOpacity onPress={clearFilters}>
            <Text style={styles.clearText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <FlatList
        data={filteredEvents}
        renderItem={renderEventItem}
        keyExtractor={(item, index) => item.id || `event-${index}`}
        contentContainerStyle={styles.eventsList}
        refreshControl={<RefreshControl />}
        ListEmptyComponent={EmptyState}
      />
    </View>
  </View>
  
  {/* MODALS */}
  <DatePicker 
    modal 
    open={showDatePicker}
    onConfirm={handleDateFilter}
  />
  <EventDetailModal 
    visible={showEventDetail}
    event={selectedEvent}
    onClose={closeModal}
  />
</View>
```

---

## 📐 Position Calculations

### **Responsive Dimensions**

```javascript
import { Dimensions, Platform, StatusBar } from 'react-native';

const { width, height } = Dimensions.get('window');

// Device type detection
const isTablet = width >= 768;
const isSmallScreen = height < 700;
const isLargeScreen = height > 900;

// Platform-specific values
const statusBarHeight = Platform.OS === 'android' 
  ? StatusBar.currentHeight || 24 
  : 0;

// Responsive header height
const headerHeight = isSmallScreen 
  ? height * 0.25    // 25% for small screens
  : isTablet 
    ? height * 0.3   // 30% for tablets
    : height * 0.28; // 28% for normal screens

// Responsive spacing
const searchBarMargin = height * 0.02;  // 2% of screen height
const cardSpacing = width * 0.05;       // 5% of screen width
```

### **Why These Percentages?**

| Element | Percentage | Reasoning |
|---------|-----------|-----------|
| Header Height | 25-30% | Enough for branding + search |
| Card Spacing | 5% | Comfortable touch targets |
| Search Margin | 2% | Visual breathing room |
| Filter Padding | 8-16px | Consistent with Material Design |

---

## 🎯 Component Positioning Details

### **1. Header Section**

```javascript
// Position: Fixed at top
styles.headerBackground = {
  // No position needed - naturally at top
}

styles.headerImageBackground = {
  width: '100%',
  height: headerHeight,  // Calculated responsive height
}

styles.headerOverlay = {
  ...StyleSheet.absoluteFillObject,  // Covers entire parent
  backgroundColor: 'rgba(0, 0, 0, 0.4)',  // 40% dark overlay
}

styles.header = {
  paddingHorizontal: SPACING.lg,  // 16-20px
  paddingTop: Platform.OS === 'ios' 
    ? (isSmallScreen ? 40 : 50)     // iOS safe area
    : StatusBar.currentHeight + (isSmallScreen ? 10 : 20),  // Android
  paddingBottom: isSmallScreen ? SPACING.md : SPACING.lg,
  flex: 1,
  justifyContent: 'space-between',  // Space between user section & search
}
```

**Visual Layout:**
```
┌─────────────────────────────────┐
│ [Safe Area Top Padding]         │
│                                  │
│ 👤 User Info      🌐 Language   │ ← userSection
│                                  │
│ [Space Between]                  │ ← flex: 1, justifyContent: space-between
│                                  │
│ 🔍 [Search Bar.............]    │ ← searchContainer
│ [Bottom Padding]                 │
└─────────────────────────────────┘
```

### **2. User Section (Horizontal Layout)**

```javascript
styles.userSection = {
  flexDirection: 'row',              // Horizontal layout
  justifyContent: 'space-between',   // Space between left & right
  alignItems: 'center',              // Vertically centered
  marginBottom: isSmallScreen ? SPACING.md : SPACING.lg,
}

styles.userInfo = {
  flex: 1,  // Takes remaining space on left
}

styles.profileRow = {
  flexDirection: 'row',   // Avatar + Language button horizontal
  alignItems: 'center',
  marginLeft: SPACING.md,
}
```

**Visual Layout:**
```
┌──────────────────────────────────────────┐
│ [UserInfo - flex: 1]    [ProfileRow]     │
│ Hello,                  👤 🌐            │
│ ADMIN                                    │
└──────────────────────────────────────────┘
```

### **3. Search Bar Positioning**

```javascript
styles.searchContainer = {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: SPACING.lg,
  gap: SPACING.sm,  // Space between elements
}

styles.searchBar = {
  flex: 1,                           // Takes full width
  flexDirection: 'row',              // Icon + Input + Clear horizontal
  alignItems: 'center',
  backgroundColor: 'rgba(255, 255, 255, 0.95)',
  borderRadius: 25,                  // Pill shape
  paddingHorizontal: SPACING.lg,
  height: isSmallScreen ? 48 : 56,   // Responsive height
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 8,
  elevation: 4,                      // Android shadow
}
```

**Visual Layout:**
```
┌────────────────────────────────────────┐
│ 🔍  [Type here...............] ✕     │
│ Icon  Input (flex: 1)       Clear    │
└────────────────────────────────────────┘
     ← 16px padding          16px →
```

### **4. Filters Container Layout**

```javascript
styles.filtersContainer = {
  paddingHorizontal: SPACING.xs,
  paddingVertical: isSmallScreen ? SPACING.sm : SPACING.md,
  borderTopWidth: 0.5,
  borderBottomWidth: 0.5,
  borderColor: COLORS.white,
  borderRadius: BORDER_RADIUS.xl,
  marginHorizontal: SPACING.sm,
}

// First Row: Category + Age (50% each)
styles.filterRow = {
  flexDirection: 'row',              // Horizontal
  justifyContent: 'space-between',   // Even spacing
  marginBottom: isSmallScreen ? SPACING.xs : SPACING.sm,
  gap: isSmallScreen ? SPACING.xs : SPACING.sm,  // Space between items
}

styles.filterItem = {
  flex: 1,  // Each takes 50% width
  marginHorizontal: isSmallScreen ? 2 : SPACING.xs,
}

// Second Row: Date (Full width)
styles.dateFilterRow = {
  flexDirection: 'row',
  justifyContent: 'center',          // Center the date filter
  marginBottom: isSmallScreen ? SPACING.xs : SPACING.xs,
}

styles.dateFilterItem = {
  width: '97%',  // Almost full width (97% for visual balance)
  marginHorizontal: isSmallScreen ? 2 : SPACING.xs,
}
```

**Visual Layout:**
```
┌─────────────────────────────────────────┐
│ [Category - 50%]    [Age Group - 50%]  │ ← Row 1
│ ┌────────────────┐  ┌────────────────┐ │
│ │ Workshop ▼     │  │ 3-5 years ▼    │ │
│ └────────────────┘  └────────────────┘ │
│                                         │
│        [Date Filter - 97%]             │ ← Row 2
│        ┌────────────────────┐          │
│        │ Select Date ▼      │          │
│        └────────────────────┘          │
└─────────────────────────────────────────┘
```

**Why 97% for Date Filter?**
- Not 100% = Visual distinction from row above
- Not 50% = Shows it's a separate filter type
- Centered = Balanced appearance

### **5. Sort Buttons Layout**

```javascript
styles.sortFilterContainer = {
  backgroundColor: COLORS.white,
  paddingHorizontal: SPACING.lg,
  borderBottomWidth: 1,
  borderBottomColor: COLORS.border || '#E5E5EA',
}

styles.sortFilterRow = {
  flexDirection: 'row',              // Label + Buttons horizontal
  alignItems: 'center',
  justifyContent: 'space-between',   // Space between label & buttons
}

styles.sortFilterLabel = {
  fontSize: FONT_SIZES.md,
  fontFamily: 'Poppins-Medium',
  color: COLORS.text,
  marginRight: SPACING.md,
}

styles.sortFilterButtons = {
  flexDirection: 'row',              // Buttons horizontal
  flexWrap: 'wrap',                  // Wrap if needed
  flex: 1,                           // Take remaining space
  marginBottom: SPACING.xs,
}

styles.sortFilterButton = {
  paddingHorizontal: isSmallScreen ? SPACING.sm : SPACING.md,
  paddingVertical: isSmallScreen ? SPACING.xs : SPACING.sm,
  marginRight: SPACING.sm,           // Space between buttons
  marginBottom: SPACING.xs,
  borderRadius: BORDER_RADIUS.md,
  backgroundColor: COLORS.lightGray || '#F2F2F7',
  borderWidth: 1,
  borderColor: COLORS.border || '#E5E5EA',
}

styles.sortFilterButtonActive = {
  backgroundColor: COLORS.primary,   // Highlighted when selected
  borderColor: COLORS.primary,
}
```

**Visual Layout:**
```
┌──────────────────────────────────────────┐
│ Sort by: [Latest] [Oldest]              │
│ Label    Button1  Button2               │
└──────────────────────────────────────────┘
  Fixed    Flex: 1 (flows horizontally)
```

### **6. Events List Header**

```javascript
styles.eventsHeader = {
  flexDirection: 'row',              // Title + Clear button horizontal
  justifyContent: 'space-between',   // Opposite ends
  alignItems: 'center',
  marginBottom: isSmallScreen ? SPACING.xs : SPACING.sm,
}

styles.eventsTitle = {
  fontSize: isSmallScreen ? FONT_SIZES.md : FONT_SIZES.lg,
  fontFamily: 'Poppins-Bold',
  color: '#2C3E50',
  marginTop: SPACING.xs,
}

styles.clearText = {
  fontSize: FONT_SIZES.sm,
  fontFamily: 'Poppins-Medium',
  color: COLORS.red,
}
```

**Visual Layout:**
```
┌─────────────────────────────────────────┐
│ 296 events found          [Clear All]  │
│ Bold text                 Red link     │
└─────────────────────────────────────────┘
```

### **7. Events List (FlatList)**

```javascript
styles.eventsContainer = {
  flex: 1,  // Takes all remaining vertical space
  paddingHorizontal: isSmallScreen ? SPACING.md : SPACING.lg,
}

styles.eventsList = {
  paddingBottom: SPACING.xl,  // Bottom padding for last item
  flexGrow: 1,                // Allows list to grow
}
```

**Visual Layout:**
```
┌─────────────────────────────────────────┐
│ [Event Card]                            │
│ ┌────────────────────────────────────┐ │
│ │ 🖼️ Image  Title                   │ │
│ │           Date, Location           │ │
│ │           Price                    │ │
│ └────────────────────────────────────┘ │
│                                         │ ← Card spacing
│ [Event Card]                            │
│ ┌────────────────────────────────────┐ │
│ │ 🖼️ Image  Title                   │ │
│ │           Date, Location           │ │
│ └────────────────────────────────────┘ │
│                                         │
│ ... (scrollable)                        │
│                                         │
│ [Bottom Padding]                        │
└─────────────────────────────────────────┘
```

---

## 📱 Responsive Layout Strategy

### **Device Breakpoints**

```javascript
// Screen size detection
const { width, height } = Dimensions.get('window');

const isTablet = width >= 768;
const isSmallScreen = height < 700;
const isLargeScreen = height > 900;

// Apply different styles based on device
const getResponsiveValue = (small, normal, large) => {
  if (isSmallScreen) return small;
  if (isLargeScreen) return large;
  return normal;
};

// Usage
const headerHeight = getResponsiveValue(
  height * 0.25,  // Small
  height * 0.28,  // Normal
  height * 0.3    // Large
);
```

### **Spacing System**

```javascript
// Define consistent spacing
const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

// Apply based on screen size
const getSpacing = (size) => {
  return isSmallScreen ? SPACING[size] * 0.75 : SPACING[size];
};
```

### **Font Sizes**

```javascript
const FONT_SIZES = {
  xs: isSmallScreen ? 10 : 12,
  sm: isSmallScreen ? 12 : 14,
  md: isSmallScreen ? 14 : 16,
  lg: isSmallScreen ? 16 : 18,
  xl: isSmallScreen ? 18 : 20,
  xxl: isSmallScreen ? 24 : 28,
  xxxl: isSmallScreen ? 28 : 32,
};
```

---

## 💻 Logic Implementation

### **State Management Structure**

```javascript
const HomeScreen = ({ navigation }) => {
  // ============================================
  // STATE: Search & Filters
  // ============================================
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAge, setSelectedAge] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [activeFilters, setActiveFilters] = useState({});
  const [sortBy, setSortBy] = useState('latest');

  // ============================================
  // STATE: Data
  // ============================================
  const [events, setEvents] = useState([]);                 // Original data
  const [filteredEvents, setFilteredEvents] = useState([]); // Filtered data

  // ============================================
  // STATE: UI
  // ============================================
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showEventDetail, setShowEventDetail] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // ============================================
  // STATE: Filter Options
  // ============================================
  const [categories, setCategories] = useState([]);
  const [ages, setAgeGroups] = useState([]);

  // ... Logic implementation below
};
```

---

## 🔄 Sorting Algorithms

### **1. Sort by Latest (Newest First)**

```javascript
/**
 * Sort events by latest using 3-tier strategy
 * Tier 1: Creation timestamp
 * Tier 2: Event date
 * Tier 3: ID
 */
const sortByLatest = (eventsArray) => {
  return eventsArray.sort((a, b) => {
    // TIER 1: Creation timestamp (when record was created)
    const timeA = a.createdAt || a.timestamp || a.created_at;
    const timeB = b.createdAt || b.timestamp || b.created_at;
    
    if (timeA && timeB) {
      const dateTimeA = new Date(timeA);
      const dateTimeB = new Date(timeB);
      
      // Check if dates are valid
      if (!isNaN(dateTimeA.getTime()) && !isNaN(dateTimeB.getTime())) {
        if (dateTimeA.getTime() !== dateTimeB.getTime()) {
          return dateTimeB - dateTimeA; // Newest first
        }
      }
    }
    
    // TIER 2: Event date (DD/MM/YYYY format)
    const dateA = new Date(a.date?.split('/').reverse().join('-') || 0);
    const dateB = new Date(b.date?.split('/').reverse().join('-') || 0);
    
    // TIER 3: ID comparison
    if (dateA.getTime() === dateB.getTime()) {
      return (b.id || '').localeCompare(a.id || '');
    }
    
    return dateB - dateA;
  });
};
```

**Example Flow:**
```
Input: [
  { id: '3', date: '15/01/2024', createdAt: '2024-01-10T10:00:00' },
  { id: '1', date: '15/01/2024', createdAt: '2024-01-15T10:00:00' },
  { id: '2', date: '20/01/2024', createdAt: '2024-01-05T10:00:00' },
]

Step 1: Sort by createdAt
→ id '1' (Jan 15) > id '3' (Jan 10) > id '2' (Jan 5)

Output: [
  { id: '1', ... }, // Newest createdAt
  { id: '3', ... },
  { id: '2', ... },
]
```

### **2. Sort by Oldest**

```javascript
const sortByOldest = (eventsArray) => {
  return eventsArray.sort((a, b) => {
    // Parse date from DD/MM/YYYY
    const dateA = new Date(a.date?.split('/').reverse().join('-') || 0);
    const dateB = new Date(b.date?.split('/').reverse().join('-') || 0);
    
    // If dates equal, sort by ID (older IDs first)
    if (dateA.getTime() === dateB.getTime()) {
      return (a.id || '').localeCompare(b.id || '');
    }
    
    return dateA - dateB; // Oldest first
  });
};
```

### **3. Sort by Name (Alphabetical)**

```javascript
const sortByName = (eventsArray) => {
  return eventsArray.sort((a, b) => {
    const nameA = (a.name || '').toLowerCase();
    const nameB = (b.name || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });
};
```

### **4. Sort by Price (Low to High)**

```javascript
const sortByPrice = (eventsArray) => {
  return eventsArray.sort((a, b) => {
    const priceA = parseFloat(a.price) || 0;
    const priceB = parseFloat(b.price) || 0;
    return priceA - priceB;
  });
};
```

### **Main Sorting Function**

```javascript
const applySorting = (eventsToSort, sortType) => {
  if (!eventsToSort || eventsToSort.length === 0) {
    return eventsToSort;
  }

  // Create copy to avoid mutating original
  const sorted = [...eventsToSort];
  
  // Debug logging
  if (sorted.length > 0) {
    console.log('Sorting:', sortType, 'Count:', sorted.length);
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

---

## 🔍 Filtering Logic

### **Main Filter Function**

```javascript
/**
 * Apply multiple filters to events
 * Combines: search, category, age, date, and custom filters
 */
const applyFilters = (
  eventsToFilter = events,
  search = searchQuery,
  category = selectedCategory,
  ageGroup = selectedAge,
  additionalFilters = {}
) => {
  // Combine all filter sources
  const combinedFilters = {
    search: search || '',
    category: category || '',
    ageGroup: ageGroup || '',
    ...activeFilters,           // Existing active filters
    ...additionalFilters,       // New filters passed
  };

  console.log('Filters applied:', combinedFilters);
  console.log('Total events:', eventsToFilter.length);

  // Step 1: Filter events
  const filtered = FilterService.filterEvents(eventsToFilter, combinedFilters);
  console.log('After filtering:', filtered.length);

  // Step 2: Apply sorting
  const sorted = applySorting(filtered, sortBy);

  // Step 3: Update UI
  setFilteredEvents(sorted);
};
```

### **Filter Service Implementation**

```javascript
// services/FilterService.js
class FilterService {
  /**
   * Filter events based on multiple criteria
   * All filters use AND logic (all must match)
   */
  static filterEvents(events, filters) {
    if (!events || !Array.isArray(events)) {
      return [];
    }
    
    return events.filter(event => {
      // ==========================================
      // FILTER 1: Search (checks multiple fields)
      // ==========================================
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        
        // Fields to search in
        const searchableFields = [
          event.name,
          event.title,
          event.description,
          event.location,
          event.city,
          event.address,
        ];
        
        // Check if any field matches
        const matchesSearch = searchableFields.some(field => 
          field?.toLowerCase().includes(searchLower)
        );
        
        if (!matchesSearch) return false;
      }
      
      // ==========================================
      // FILTER 2: Category
      // ==========================================
      if (filters.category && filters.category !== 'All') {
        const eventCategory = event.type || event.category || '';
        if (eventCategory !== filters.category) {
          return false;
        }
      }
      
      // ==========================================
      // FILTER 3: Age Group
      // ==========================================
      if (filters.ageGroup && filters.ageGroup !== 'All') {
        const eventAge = event.ageGroup || '';
        if (eventAge !== filters.ageGroup) {
          return false;
        }
      }
      
      // ==========================================
      // FILTER 4: Date
      // ==========================================
      if (filters.date) {
        const filterDate = new Date(filters.date);
        filterDate.setHours(0, 0, 0, 0);
        
        // Parse DD/MM/YYYY format
        if (event.date && event.date.includes('/')) {
          const [day, month, year] = event.date.split('/');
          const eventDate = new Date(year, month - 1, day);
          eventDate.setHours(0, 0, 0, 0);
          
          if (eventDate.getTime() !== filterDate.getTime()) {
            return false;
          }
        }
      }
      
      // All filters passed
      return true;
    });
  }
}

export default FilterService;
```

**Filter Logic Flow:**
```
Input: 1000 events

↓ Search: "party"
→ 150 events (name/description contains "party")

↓ Category: "Birthday"
→ 50 events (type = "Birthday")

↓ Age Group: "5-7 years"
→ 20 events (ageGroup = "5-7 years")

↓ Date: "25/12/2024"
→ 5 events (date = "25/12/2024")

Final Output: 5 events matching ALL filters
```

---

## 🎛️ Handler Functions

### **1. Search Handler**

```javascript
const handleSearch = (text) => {
  // Update search state
  setSearchQuery(text);
  
  // Apply filters with new search term
  applyFilters(
    events,           // All events
    text,            // New search
    selectedCategory,
    selectedAge
  );
};
```

**Flow:**
```
User types "workshop"
  ↓
setSearchQuery("workshop")
  ↓
applyFilters(events, "workshop", ...)
  ↓
Filter events containing "workshop"
  ↓
Sort filtered results
  ↓
Update UI
```

### **2. Category Filter Handler**

```javascript
const handleCategoryFilter = (category) => {
  // Update category state
  setSelectedCategory(category);
  
  // Apply all filters including new category
  applyFilters(
    events,
    searchQuery,
    category,      // New category
    selectedAge
  );
};
```

### **3. Age Filter Handler**

```javascript
const handleAgeFilter = (age) => {
  // Update age state
  setSelectedAge(age);
  
  // Apply all filters including new age
  applyFilters(
    events,
    searchQuery,
    selectedCategory,
    age           // New age group
  );
};
```

### **4. Date Filter Handler**

```javascript
const handleDateFilter = (date) => {
  console.log('Date selected:', date.toDateString());
  
  // Update date state
  setSelectedDate(date);
  setShowDatePicker(false);  // Close picker
  
  // Update active filters with date
  const updatedFilters = { ...activeFilters, date };
  setActiveFilters(updatedFilters);
  
  // Apply all filters including new date
  applyFilters(
    events,
    searchQuery,
    selectedCategory,
    selectedAge,
    updatedFilters  // Include date in filters
  );
};
```

### **5. Sort Change Handler**

```javascript
const handleSortChange = (sortType) => {
  // Update sort state
  setSortBy(sortType);
  
  // Re-apply filters with new sort
  // This will use current filteredEvents and re-sort them
  applyFilters(
    events,
    searchQuery,
    selectedCategory,
    selectedAge
  );
};
```

### **6. Clear Filters Handler**

```javascript
const clearFilters = () => {
  // Reset all filter states
  setSearchQuery('');
  setSelectedCategory('');
  setSelectedAge('');
  setSelectedDate(null);
  setActiveFilters({});
  
  // Show all events with current sort
  const sorted = applySorting(events, sortBy);
  setFilteredEvents(sorted);
};
```

### **7. Utility Functions**

```javascript
/**
 * Check if any filters are active
 */
const hasActiveFilters = () => {
  return (
    searchQuery ||
    selectedCategory ||
    selectedAge ||
    selectedDate ||
    activeFilters.date ||
    activeFilters.category ||
    activeFilters.ageGroup
  );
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

/**
 * Format date for display
 */
const formatDate = (date) => {
  if (!date) return 'Date';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};
```

---

## 🔴 Real-time Updates

### **Setting Up Listener**

```javascript
useEffect(() => {
  console.log('Setting up real-time listener...');
  
  // Create listener
  const unsubscribe = EventService.listenToEvents(
    // Success callback
    (eventsData) => {
      console.log('Received:', eventsData.length, 'events');
      
      // Update original data
      setEvents(eventsData);
      
      // Re-apply current filters to new data
      applyFilters(
        eventsData,
        searchQuery,
        selectedCategory,
        selectedAge
      );
      
      setLoading(false);
    },
    // Error callback
    (error) => {
      console.error('Listener error:', error);
      setLoading(false);
      Alert.alert('Error', 'Failed to load events');
    }
  );
  
  // Cleanup on unmount
  return () => {
    console.log('Cleaning up listener...');
    unsubscribe();
  };
}, []); // Empty deps = runs once on mount
```

**What This Does:**
1. Connects to database on mount
2. Listens for any data changes
3. Automatically updates UI when data changes
4. Maintains current filters and sort
5. Cleans up on unmount

### **Listener Service (Firebase Example)**

```javascript
// services/EventService.js
import database from '@react-native-firebase/database';

class EventService {
  static listenToEvents(onSuccess, onError) {
    try {
      const eventsRef = database().ref('events');
      
      // Set up listener
      const listener = eventsRef.on(
        'value',
        (snapshot) => {
          const data = snapshot.val();
          
          // Convert object to array
          const eventsArray = data 
            ? Object.keys(data).map(key => ({
                id: key,
                ...data[key]
              }))
            : [];
          
          // Call success callback
          onSuccess(eventsArray);
        },
        (error) => {
          // Call error callback
          onError(error);
        }
      );
      
      // Return unsubscribe function
      return () => eventsRef.off('value', listener);
      
    } catch (error) {
      onError(error);
      return () => {}; // Empty cleanup function
    }
  }
}

export default EventService;
```

---

## 📋 Complete Styling Reference

### **Container Styles**

```javascript
const styles = StyleSheet.create({
  // ==========================================
  // MAIN CONTAINER
  // ==========================================
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  
  // ==========================================
  // HEADER SECTION
  // ==========================================
  headerBackground: {
    // No explicit positioning needed
  },
  
  headerImageBackground: {
    width: '100%',
    height: headerHeight,  // Calculated: 25-30% of screen
  },
  
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' 
      ? (isSmallScreen ? 40 : 50)
      : StatusBar.currentHeight + (isSmallScreen ? 10 : 20),
    paddingBottom: isSmallScreen ? SPACING.md : SPACING.lg,
    flex: 1,
    justifyContent: 'space-between',
  },
  
  // ==========================================
  // USER SECTION
  // ==========================================
  userSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: isSmallScreen ? SPACING.md : SPACING.lg,
  },
  
  userInfo: {
    flex: 1,
  },
  
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.md,
  },
  
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#7BA7A7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  greeting: {
    fontSize: isSmallScreen ? FONT_SIZES.md : FONT_SIZES.lg,
    color: 'rgba(255, 255, 255, 0.9)',
    fontFamily: "Poppins-Regular",
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  
  userName: {
    fontSize: isSmallScreen ? FONT_SIZES.xl : FONT_SIZES.xxxl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    lineHeight: isSmallScreen ? 28 : 36,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  
  // ==========================================
  // SEARCH BAR
  // ==========================================
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 25,
    paddingHorizontal: SPACING.lg,
    height: isSmallScreen ? 48 : 56,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderColor: COLORS.primary,
    borderWidth: 0.5,
  },
  
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: '#2C3E50',
    fontFamily: "Poppins-Regular",
  },
  
  // ==========================================
  // FILTERS SECTION
  // ==========================================
  mainContent: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  
  filtersContainer: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: isSmallScreen ? SPACING.sm : SPACING.md,
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    marginHorizontal: SPACING.sm,
  },
  
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: isSmallScreen ? SPACING.xs : SPACING.sm,
    gap: isSmallScreen ? SPACING.xs : SPACING.sm,
  },
  
  filterItem: {
    flex: 1,
    marginHorizontal: isSmallScreen ? 2 : SPACING.xs,
  },
  
  dateFilterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: isSmallScreen ? SPACING.xs : SPACING.xs,
  },
  
  dateFilterItem: {
    width: '97%',
    marginHorizontal: isSmallScreen ? 2 : SPACING.xs,
  },
  
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    minHeight: isSmallScreen ? 40 : 48,
    ...SHADOWS.small,
  },
  
  dropdownActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(74, 155, 142, 0.1)',
    borderWidth: 2,
  },
  
  // ==========================================
  // SORT SECTION
  // ==========================================
  sortFilterContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border || '#E5E5EA',
  },
  
  sortFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  sortFilterLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginRight: SPACING.md,
  },
  
  sortFilterButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
    marginBottom: SPACING.xs,
  },
  
  sortFilterButton: {
    paddingHorizontal: isSmallScreen ? SPACING.sm : SPACING.md,
    paddingVertical: isSmallScreen ? SPACING.xs : SPACING.sm,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.lightGray || '#F2F2F7',
    borderWidth: 1,
    borderColor: COLORS.border || '#E5E5EA',
  },
  
  sortFilterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  
  sortFilterButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
  },
  
  sortFilterButtonTextActive: {
    color: COLORS.white,
    fontFamily: 'Poppins-Medium',
  },
  
  // ==========================================
  // EVENTS LIST
  // ==========================================
  eventsContainer: {
    flex: 1,
    paddingHorizontal: isSmallScreen ? SPACING.md : SPACING.lg,
  },
  
  eventsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: isSmallScreen ? SPACING.xs : SPACING.sm,
  },
  
  eventsTitle: {
    fontSize: isSmallScreen ? FONT_SIZES.md : FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: '#2C3E50',
    marginTop: SPACING.xs,
  },
  
  clearText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
    color: COLORS.red,
  },
  
  eventsList: {
    paddingBottom: SPACING.xl,
    flexGrow: 1,
  },
  
  // ==========================================
  // EMPTY STATE
  // ==========================================
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  
  emptyStateTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  
  emptyStateSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontFamily: "Poppins-Regular",
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  
  // ==========================================
  // LOADING STATE
  // ==========================================
  loadingScreenContainer: {
    flex: 1,
  },
  
  loadingImageBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  
  loadingContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  
  loadingText: {
    marginTop: SPACING.lg,
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Medium',
    color: COLORS.white,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
```

---

## 🧪 Testing Examples

### **Unit Tests for Sorting**

```javascript
// __tests__/sorting.test.js
import { applySorting } from '../utils/sorting';

describe('Sorting Functions', () => {
  const mockEvents = [
    { 
      id: '1', 
      name: 'Event C', 
      date: '01/01/2024', 
      createdAt: '2024-01-01T10:00:00',
      price: '15'
    },
    { 
      id: '2', 
      name: 'Event A', 
      date: '15/01/2024', 
      createdAt: '2024-01-15T10:00:00',
      price: '10'
    },
    { 
      id: '3', 
      name: 'Event B', 
      date: '10/01/2024', 
      createdAt: '2024-01-10T10:00:00',
      price: '20'
    },
  ];

  test('sorts by latest creation date', () => {
    const sorted = applySorting(mockEvents, 'latest');
    expect(sorted[0].id).toBe('2');  // Jan 15 - newest
    expect(sorted[1].id).toBe('3');  // Jan 10
    expect(sorted[2].id).toBe('1');  // Jan 1 - oldest
  });

  test('sorts by oldest event date', () => {
    const sorted = applySorting(mockEvents, 'oldest');
    expect(sorted[0].id).toBe('1');  // Jan 1
    expect(sorted[1].id).toBe('3');  // Jan 10
    expect(sorted[2].id).toBe('2');  // Jan 15
  });

  test('sorts by name alphabetically', () => {
    const sorted = applySorting(mockEvents, 'name');
    expect(sorted[0].name).toBe('Event A');
    expect(sorted[1].name).toBe('Event B');
    expect(sorted[2].name).toBe('Event C');
  });

  test('sorts by price low to high', () => {
    const sorted = applySorting(mockEvents, 'price');
    expect(sorted[0].price).toBe('10');
    expect(sorted[1].price).toBe('15');
    expect(sorted[2].price).toBe('20');
  });
});
```

### **Unit Tests for Filtering**

```javascript
// __tests__/filtering.test.js
import FilterService from '../services/FilterService';

describe('Filtering Functions', () => {
  const mockEvents = [
    { 
      id: '1', 
      name: 'Birthday Workshop', 
      category: 'Workshop',
      ageGroup: '3-5 years',
      location: 'Milan'
    },
    { 
      id: '2', 
      name: 'Christmas Party', 
      category: 'Party',
      ageGroup: '6-8 years',
      location: 'Rome'
    },
    { 
      id: '3', 
      name: 'Summer Camp', 
      category: 'Camp',
      ageGroup: '3-5 years',
      location: 'Florence'
    },
  ];

  test('filters by search term', () => {
    const filters = { search: 'party' };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Christmas Party');
  });

  test('filters by category', () => {
    const filters = { category: 'Workshop' };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(1);
    expect(filtered[0].category).toBe('Workshop');
  });

  test('filters by age group', () => {
    const filters = { ageGroup: '3-5 years' };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(2);
  });

  test('filters by multiple criteria (AND logic)', () => {
    const filters = { 
      category: 'Workshop', 
      ageGroup: '3-5 years' 
    };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Birthday Workshop');
  });

  test('returns empty array for no matches', () => {
    const filters = { search: 'nonexistent' };
    const filtered = FilterService.filterEvents(mockEvents, filters);
    expect(filtered.length).toBe(0);
  });
});
```

---

## 🎯 Quick Reference Cheat Sheet

### **State Variables**
```javascript
searchQuery        // Text search
selectedCategory   // Dropdown value
selectedAge        // Dropdown value
selectedDate       // Date object
sortBy            // 'latest' | 'oldest' | 'name' | 'price'
events            // Original data
filteredEvents    // Filtered + sorted data
```

### **Main Functions**
```javascript
applySorting()     // Sort array by type
applyFilters()     // Filter and sort data
handleSearch()     // Update search
handleCategoryFilter() // Update category
handleAgeFilter()  // Update age
handleDateFilter() // Update date
handleSortChange() // Change sort type
clearFilters()     // Reset all filters
```

### **UI Positioning Summary**
```javascript
Header:     25-30% of screen height
Filters:    2 rows (row 1: 50/50, row 2: 97% width)
Sort:       Horizontal with label + buttons
List:       flex: 1 (remaining space)
```

### **Responsive Values**
```javascript
isSmallScreen: height < 700
isTablet:      width >= 768
isLargeScreen: height > 900
```

---

## 🚀 Implementation Checklist

### **Setup Phase**
- [ ] Define state variables (search, filters, data)
- [ ] Set up responsive calculations (screen size, spacing)
- [ ] Create constants (colors, fonts, spacing)
- [ ] Set up real-time listener

### **UI Phase**
- [ ] Build header section (user + search)
- [ ] Create filters layout (2 rows)
- [ ] Add sort buttons
- [ ] Implement events list (FlatList)
- [ ] Add empty state component

### **Logic Phase**
- [ ] Implement sorting functions (4 types)
- [ ] Create filter service
- [ ] Build handler functions
- [ ] Add clear filters function
- [ ] Set up real-time updates

### **Styling Phase**
- [ ] Apply responsive styles
- [ ] Add shadows and elevation
- [ ] Implement active states
- [ ] Test on different screen sizes

### **Testing Phase**
- [ ] Unit test sorting
- [ ] Unit test filtering
- [ ] Test real-time updates
- [ ] Test on physical devices

---

## 📚 Additional Resources

### **Key Concepts Used**
- **Flexbox Layout** - For responsive positioning
- **State Management** - For reactive UI
- **Array Methods** - filter(), sort(), map()
- **Real-time Listeners** - For live data sync
- **Responsive Design** - For multi-device support

### **Best Practices Applied**
✅ Immutable data (never mutate original arrays)
✅ Single source of truth (state-driven UI)
✅ Separation of concerns (logic vs presentation)
✅ Performance optimization (memoization, virtualization)
✅ Error handling (try-catch, fallbacks)
✅ Accessibility (touch targets, readable text)

### **Common Patterns**
- **Container/Presenter** - Separate logic from UI
- **Service Layer** - Encapsulate business logic
- **Hooks** - Reusable stateful logic
- **Responsive Design** - Adapt to screen sizes

---

## 🎓 Conclusion

This guide provides a **complete, production-ready** implementation of sorting and filtering with detailed UI positioning explanations.

### **What You Get:**
✅ Complete UI layout with exact positioning
✅ Responsive design for all screen sizes
✅ Full sorting implementation (4 types)
✅ Multi-criteria filtering
✅ Real-time data synchronization
✅ Performance optimizations
✅ Testing examples
✅ Reusable for any app

### **Use This For:**
- 📱 Event listings
- 🛒 Product catalogs  
- 📝 Blog/article lists
- 👥 User directories
- 📊 Data dashboards
- 🎫 Booking systems
- 📍 Location-based apps
- 🎬 Media libraries

**Happy coding!** 🚀

---

*Last Updated: 2024*
*Version: 1.0*


