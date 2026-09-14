export default {
  // Common
  common: {
    hello: 'Hello',
    search: 'Search...',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    back: 'Back',
    next: 'Next',
    done: 'Done',
    ok: 'OK',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    free: 'Free',
    paid: 'Paid',
    selectLanguage: 'Select Language',
    close: 'Close',
    confirm: 'Confirm',
    retry: 'Retry',
    yes: 'Yes',
    no: 'No',
    continue: 'Continue',
    update: 'Update',
    create: 'Create',
    modify: 'Modify',
    remove: 'Remove',
    add: 'Add',
    view: 'View',
    details: 'Details',
    status: 'Status',
    payment: 'Payment',
    accept: 'Accept',
    decline: 'Decline',
    latest: 'Latest',
    oldest: 'Oldest',
    name: 'Name',
    price: 'Price',
    eventDate: 'Event Date',
    customer: 'Customer',
    all: 'All',
    total: 'Total',
    confirmed: 'Confirmed',
    pending: 'Pending',
    cancelled: 'Cancelled',
    paid: 'Paid',
    failed: 'Failed',
    unknown: 'Unknown',
    fetching: 'Fetching',
    filtering: 'Filtering',
    loadingAll: 'Loading all',
    pleaseWait: 'Please wait',
    operationInProgress: 'This operation may take a few seconds',
    fetchingBookedEvents: 'Fetching booked events...',
    filteringConfirmedBookings: 'Filtering confirmed bookings...',
    filteringPendingBookings: 'Filtering pending bookings...',
    filteringCancelledBookings: 'Filtering cancelled bookings...',
    loadingAllBookings: 'Loading all bookings...',
  },

  // Navigation
  navigation: {
    home: 'Home',
    profile: 'Profile',
    addEvent: 'Add Event',
    events: 'Events',
    bookings: 'Bookings',
  },

  // Booking Events Screen
  bookings: {
    title: 'Event Bookings',
    subtitle: 'Manage all event reservations',
    myBookings: 'My Bookings',
    myBookingsSubtitle: 'View your event reservations',
    searchPlaceholder: 'Search bookings, events, or users...',
    clearSearch: 'Clear search',
    noBookingsTitle: 'No Bookings Found',
    noBookingsMessage: 'There are no event bookings to display at the moment.',
    noBookingsFiltered: 'No bookings match your search criteria',
    clearFilters: 'Clear Filters',
    loadingBookings: 'Loading bookings...',
    refreshing: 'Refreshing...',
    retry: 'Retry',
    
    // Statistics
    overview: 'Booking Overview',
    totalBookings: 'Total',
    confirmedBookings: 'Confirmed',
    pendingBookings: 'Pending',
    cancelledBookings: 'Cancelled',
    totalRevenue: 'Total Revenue',
    
    // Status
    status: {
      confirmed: 'Confirmed',
      pending: 'Pending',
      cancelled: 'Cancelled',
      unknown: 'Unknown'
    },
    
    // Payment Status
    payment: {
      paid: 'Paid',
      pending: 'Pending',
      failed: 'Failed',
      unknown: 'Unknown'
    },
    
    // Actions
    actions: {
      updateStatus: 'Update Status',
      updatePayment: 'Update Payment',
      cancelBooking: 'Cancel Booking',
      viewDetails: 'View Details',
      selectStatus: 'Select new status',
      selectPayment: 'Select payment status',
      cancelReason: 'Please provide a reason for cancellation:',
      cannotCancel: 'Cannot Cancel',
      cannotCancelMessage: 'This booking cannot be cancelled.',
      accept: 'Accept',
      decline: 'Decline',
      edit: 'Edit',
    },
    
    // Messages
    messages: {
      statusUpdated: 'Booking status updated successfully',
      paymentUpdated: 'Payment status updated successfully',
      bookingCancelled: 'Booking cancelled successfully',
      updateFailed: 'Failed to update booking',
      cancelFailed: 'Failed to cancel booking',
      loadFailed: 'Failed to load bookings data',
    },
    
    // Booking Details
    details: {
      bookedOn: 'Booked on',
      eventDate: 'Event Date',
      participants: 'Participants',
      adults: 'Adults',
      kids: 'Kids',
      amount: 'Amount',
      specialRequests: 'Special Requests',
      noRequests: 'No special requests',
      customerDetails: 'Customer Details',
      name: 'Name',
      email: 'Email',
      phone: 'Phone',
      bookingStatus: 'Booking Status',
      paymentStatus: 'Payment Status',
    },
    
    // Filters
    filters: {
      showingResults: 'Showing {{count}} of {{total}} bookings',
      showingAll: '{{count}} bookings total',
    }
  },

  // Login Screen
  login: {
    title: 'Welcome',
    subtitle: 'Sign in to continue',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign In',
    forgotPassword: 'Forgot Password?',
    noAccount: "Don't have an account?",
    signUp: 'Sign Up',
  },

  // Home Screen
  home: {
    greeting: 'Hello,',
    searchPlaceholder: 'Search...',
    eventsFound: '{{count}} events found',
    eventsFound_plural: '{{count}} events found',
    clearAll: 'Clear All',
    noEventsTitle: 'No events found',
    noEventsSubtitle: 'Try adjusting your filters',
    noEventsEmpty: 'Check back later for new events',
    filters: {
      state: 'State',
      city: 'City',
      date: 'Date',
      sort: 'Sort',
      sortBy: 'Sort by',
    },
  },

  // Add Event Screen
  addEvent: {
    title: 'Create Event',
    editTitle: 'Edit Event',
    
    // Section titles
    eventDetails: 'Event Details',
    locationDate: 'Location & Date',
    eventInfo: 'Event Information',
    pricing: 'Pricing',
    eventImage: 'Event Image',
    
    // Form fields
    eventName: 'Event Name',
    eventNamePlaceholder: 'Enter event name',
    eventNameRequired: 'Event name is required',
    
    description: 'Description',
    descriptionPlaceholder: 'Describe your event...',
    descriptionRequired: 'Event description is required',
    
    city: 'City',
    cityPlaceholder: 'Enter city',
    cityRequired: 'City is required',
    
    address: 'Full Address',
    addressPlaceholder: 'Enter complete event address...',
    addressRequired: 'Event address is required',
    minAge: 'Minimum Age',
    maxAge: 'Maximum Age',
    minAgePlaceholder: 'Min age (years)',
    maxAgePlaceholder: 'Max age (years)',
    eventDate: 'Event Date',
    update: 'Update Event',
    selectDate: 'Select date',
    category: 'Category',
    ageGroup: 'Age Group',
    price: 'Price (€)',
    addImageSubtext: 'Choose from gallery or take a photo',
  },
  
  filters: {
    title: 'Filter Events',
    date: 'Date',
    category: 'Category',
    ageGroup: 'Age Group',
    selectDate: 'Select Date',
    selectEventDate: 'Select Event Date',
    allCategories: 'All Categories',
    allAges: 'All Ages',
    activeFilters: 'Active Filters',
    reset: 'Reset',
    apply: 'Apply Filters',
    
    eventDate: 'Event Date',
    selectDate: 'Select event date',
    dateRequired: 'Event date is required',
    
    category: 'Category',
    ageGroup: 'Age Group',
    
    price: 'Price (€)',
    pricePlaceholder: 'Enter price (leave empty for free events)',
    priceInvalid: 'Price must be a valid number',
    
    // Image upload
    addImage: 'Add Event Image',
    addImageSubtext: 'Choose from gallery or take a photo',
    removeImage: 'Remove Image',
    changeImage: 'Change Image',
    imageFailedToLoad: 'Image failed to load',
    
    // Actions
    publish: 'Publish Event',
    update: 'Update Event',
    
    // Validation messages
    validationError: 'Please fix the errors and try again',
    success: 'Event saved successfully!',
    error: 'Failed to save event. Please try again.',
    
    // Permissions
    permissionRequired: 'Permission Required',
    cameraPermission: 'Camera access is needed to take photos for events',
    galleryPermission: 'Photo library access is needed to select images for events',
    Type:"Type"
  },

  // Event Details Screen
  eventDetails: {
    bookedPlaces: 'Booked places',
    availablePlaces: 'Available places',
    capacityOptional: 'Total places (optional)',
    capacityNotSet: 'Capacity not set',
    capacityHelp: 'Total adult and child places. Leave blank if no capacity is defined.',
    capacityInvalid: 'Enter a non-negative whole number.',
    placesHelp: 'Includes pending reservations. Cancelled bookings are excluded.',
    loadingPlaces: 'Loading booked places',
    placesUnavailable: 'Booked places could not be loaded. Reopen the event to try again.',
    modify: 'Modify Event',
    delete: 'Delete Event',
    date: 'Date',
    location: 'Location',
    age: 'Age',
    years: 'years',
    cost: 'Cost',
    free: 'Free',
    type: "Type"
  },

  // Profile Screen
  profile: {
    title: 'Your Profile',
    balance: 'Your balance',
    modifyProfile: 'Modify Profile',
    whatsappInfo: 'Request info on WhatsApp',
    privacyPolicy: 'Privacy Policy',
    logout: 'Logout',
    language: 'Language',
    settings: 'Settings',
  },

  // Event Categories
  events: {
    playgroup: 'Playgroup',
    openDay: 'Open Day',
    workshop: 'Workshop',
    party: 'Party',
    educational: 'Educational',
  },

  // Age Groups
  ages: {
    '0-6': '0-6 years',
    '3-12': '3-12 years',
    '6-12': '6-12 years',
    '0-3': '0-3 years',
    'all': 'All ages',
    yearsOld: 'YEARS OLD',
    allAges: 'ALL AGES',
  },

  // Locations
  locations: {
    catania: 'Catania',
    tremestieriEtneo: 'Tremestieri Etneo',
    palermo: 'Palermo',
    messina: 'Messina',
  },
};
