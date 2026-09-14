export default {
  // Common
  common: {
    hello: 'Ciao',
    search: 'Ricerca...',
    save: 'Salva',
    cancel: 'Annulla',
    delete: 'Elimina',
    edit: 'Modifica',
    back: 'Indietro',
    next: 'Avanti',
    done: 'Fatto',
    ok: 'OK',
    loading: 'Caricamento...',
    error: 'Errore',
    success: 'Successo',
    free: 'Gratuito',
    paid: 'A pagamento',
    selectLanguage: 'Seleziona Lingua',
    close: 'Chiudi',
    confirm: 'Conferma',
    retry: 'Riprova',
    yes: 'Sì',
    no: 'No',
    continue: 'Continua',
    update: 'Aggiorna',
    create: 'Crea',
    modify: 'Modifica',
    remove: 'Rimuovi',
    add: 'Aggiungi',
    view: 'Visualizza',
    details: 'Dettagli',
    status: 'Stato',
    payment: 'Pagamento',
    accept: 'Accetta',
    decline: 'Rifiuta',
    latest: 'Più Recenti',
    oldest: 'Più Vecchi',
    name: 'Nome',
    price: 'Prezzo',
    eventDate: 'Data Evento',
    customer: 'Cliente',
    all: 'Tutti',
    total: 'Totale',
    confirmed: 'Confermate',
    pending: 'In Attesa',
    cancelled: 'Annullate',
    paid: 'Pagato',
    failed: 'Fallito',
    unknown: 'Sconosciuto',
    fetching: 'Recupero',
    filtering: 'Filtro',
    loadingAll: 'Caricamento tutti',
    pleaseWait: 'Attendere prego',
    operationInProgress: 'Questa operazione potrebbe richiedere alcuni secondi',
    fetchingBookedEvents: 'Recupero eventi prenotati...',
    filteringConfirmedBookings: 'Filtro prenotazioni confermate...',
    filteringPendingBookings: 'Filtro prenotazioni in attesa...',
    filteringCancelledBookings: 'Filtro prenotazioni annullate...',
    loadingAllBookings: 'Caricamento tutte le prenotazioni...',
  },

  // Navigation
  navigation: {
    home: 'Home',
    profile: 'Profilo',
    addEvent: 'Crea Evento',
    events: 'Eventi',
    bookings: 'Prenotazioni',
  },

  // Booking Events Screen
  bookings: {
    title: 'Prenotazioni Eventi',
    subtitle: 'Gestisci tutte le prenotazioni degli eventi',
    myBookings: 'Le Mie Prenotazioni',
    myBookingsSubtitle: 'Visualizza le tue prenotazioni degli eventi',
    searchPlaceholder: 'Cerca prenotazioni, eventi o utenti...',
    clearSearch: 'Cancella ricerca',
    noBookingsTitle: 'Nessuna Prenotazione Trovata',
    noBookingsMessage: 'Non ci sono prenotazioni di eventi da visualizzare al momento.',
    noBookingsFiltered: 'Nessuna prenotazione corrisponde ai tuoi criteri di ricerca',
    clearFilters: 'Cancella Filtri',
    loadingBookings: 'Caricamento prenotazioni...',
    refreshing: 'Aggiornamento...',
    retry: 'Riprova',
    
    // Statistics
    overview: 'Panoramica Prenotazioni',
    totalBookings: 'Totale',
    confirmedBookings: 'Confermate',
    pendingBookings: 'In Attesa',
    cancelledBookings: 'Annullate',
    totalRevenue: 'Ricavo Totale',
    
    // Status
    status: {
      confirmed: 'Confermata',
      pending: 'In Attesa',
      cancelled: 'Annullata',
      unknown: 'Sconosciuto'
    },
    
    // Payment Status
    payment: {
      paid: 'Pagato',
      pending: 'In Attesa',
      failed: 'Fallito',
      unknown: 'Sconosciuto'
    },
    
    // Actions
    actions: {
      updateStatus: 'Aggiorna Stato',
      updatePayment: 'Aggiorna Pagamento',
      cancelBooking: 'Annulla Prenotazione',
      viewDetails: 'Visualizza Dettagli',
      selectStatus: 'Seleziona nuovo stato:',
      selectPayment: 'Seleziona stato pagamento:',
      cancelReason: 'Fornisci un motivo per l\'annullamento:',
      cannotCancel: 'Impossibile Annullare',
      cannotCancelMessage: 'Questa prenotazione non può essere annullata.',
      accept: 'Accetta',
      decline: 'Rifiuta',
      edit: 'Modifica',
    },
    
    // Messages
    messages: {
      statusUpdated: 'Stato prenotazione aggiornato con successo',
      paymentUpdated: 'Stato pagamento aggiornato con successo',
      bookingCancelled: 'Prenotazione annullata con successo',
      updateFailed: 'Aggiornamento prenotazione fallito',
      cancelFailed: 'Annullamento prenotazione fallito',
      loadFailed: 'Caricamento dati prenotazioni fallito',
    },
    
    // Booking Details
    details: {
      bookedOn: 'Prenotato il',
      eventDate: 'Data Evento',
      participants: 'Partecipanti',
      adults: 'Adulti',
      kids: 'Bambini',
      amount: 'Importo',
      specialRequests: 'Richieste Speciali',
      noRequests: 'Nessuna richiesta speciale',
      customerDetails: 'Dettagli Cliente',
      name: 'Nome',
      email: 'Email',
      phone: 'Telefono',
      bookingStatus: 'Stato Prenotazione',
      paymentStatus: 'Stato Pagamento',
    },
    
    // Filters
    filters: {
      showingResults: 'Mostrando {{count}} di {{total}} prenotazioni',
      showingAll: '{{count}} prenotazioni totali',
    }
  },

  // Login Screen
  login: {
    title: 'Benvenuto',
    subtitle: 'Accedi per continuare',
    email: 'Email',
    password: 'Password',
    signIn: 'Accedi',
    forgotPassword: 'Password dimenticata?',
    noAccount: 'Non hai un account?',
    signUp: 'Registrati',
  },

  // Home Screen
  home: {
    greeting: 'Ciao,',
    searchPlaceholder: 'Ricerca...',
    eventsFound: '{{count}} eventi trovati',
    eventsFound_plural: '{{count}} eventi trovati',
    clearAll: 'Cancella Tutto',
    noEventsTitle: 'Nessun evento trovato',
    noEventsSubtitle: 'Prova a modificare i filtri',
    noEventsEmpty: 'Torna più tardi per nuovi eventi',
    filters: {
      state: 'Stato',
      city: 'Città',
      date: 'Data',
      sort: 'Ordina',
      sortBy: 'Ordina per',
    },
  },

  // Add Event Screen
  addEvent: {
    title: 'Crea evento',
    editTitle: 'Modifica evento',
    eventDate: 'Data evento',
    
    
    // Section titles
    eventDetails: 'Dettagli evento',
    locationDate: 'Luogo e Data',
    eventInfo: 'Informazioni evento',
    pricing: 'Prezzi',
    eventImage: 'Immagine evento',
    
    // Form fields
    eventName: 'Nome evento',
    eventNamePlaceholder: 'Inserisci il nome dell\'evento',
    eventNameRequired: 'Il nome dell\'evento è obbligatorio',
    
    description: 'Descrizione',
    descriptionPlaceholder: 'Descrivi il tuo evento...',
    descriptionRequired: 'La descrizione dell\'evento è obbligatoria',
    
    city: 'Città',
    cityPlaceholder: 'Inserisci la città',
    cityRequired: 'La città è obbligatoria',
    
    address: 'Indirizzo Completo',
    addressPlaceholder: 'Inserisci l\'indirizzo completo dell\'evento...',
    addressRequired: 'L\'indirizzo dell\'evento è richiesto',
    minAge: 'Età Minima',
    maxAge: 'Età Massima',
    minAgePlaceholder: 'Età min (anni)',
    maxAgePlaceholder: 'Età max (anni)',
    update: 'Aggiorna evento',
    selectDate: 'Seleziona data',
    category: 'Categoria',
    ageGroup: 'Fascia d\'età',
    price: 'Prezzo (€)',
    pricePlaceholder: 'Inserisci il prezzo (lascia vuoto per eventi gratuiti)',
    priceInvalid: 'Il prezzo deve essere un numero valido',
    addImageSubtext: 'Scegli dalla galleria o scatta una foto',
  },
  
  filters: {
    title: 'Filtra Eventi',
    date: 'Data',
    category: 'Categoria',
    ageGroup: 'Fascia d\'Età',
    selectDate: 'Seleziona Data',
    selectEventDate: 'Seleziona Data Evento',
    allCategories: 'Tutte le Categorie',
    allAges: 'Tutte le Età',
    activeFilters: 'Filtri Attivi',
    reset: 'Reimposta',
    apply: 'Applica Filtri',
    
    eventDate: 'Data evento',
    selectDate: 'Seleziona data evento',
    dateRequired: 'La data dell\'evento è obbligatoria',
    
    category: 'Categoria',
    ageGroup: 'Fascia d\'età',
    
    price: 'Prezzo (€)',
    pricePlaceholder: 'Inserisci il prezzo (lascia vuoto per eventi gratuiti)',
    priceInvalid: 'Il prezzo deve essere un numero valido',
    
    // Image upload
    addImage: 'Aggiungi immagine evento',
    addImageSubtext: 'Scegli dalla galleria o scatta una foto',
    removeImage: 'Rimuovi immagine',
    changeImage: 'Cambia immagine',
    imageFailedToLoad: 'Caricamento immagine fallito',
    
    // Actions
    publish: 'Pubblica evento',
    update: 'Aggiorna evento',
    
    // Validation messages
    validationError: 'Correggi gli errori e riprova',
    success: 'Evento salvato con successo!',
    error: 'Impossibile salvare l\'evento. Riprova.',
    
    // Permissions
    permissionRequired: 'Permesso richiesto',
    cameraPermission: 'L\'accesso alla fotocamera è necessario per scattare foto per gli eventi',
    galleryPermission: 'L\'accesso alla galleria foto è necessario per selezionare immagini per gli eventi',
    Type:"Tipo"
  },

  // Event Details Screen
  eventDetails: {
    bookedPlaces: 'Posti prenotati',
    availablePlaces: 'Posti disponibili',
    capacityOptional: 'Posti totali (facoltativo)',
    capacityNotSet: 'Capienza non impostata',
    capacityHelp: 'Posti totali per adulti e bambini. Lascia vuoto se la capienza non è definita.',
    capacityInvalid: 'Inserisci un numero intero non negativo.',
    placesHelp: 'Include le prenotazioni in attesa. Le prenotazioni annullate sono escluse.',
    loadingPlaces: 'Caricamento posti prenotati',
    placesUnavailable: 'Impossibile caricare i posti prenotati. Riapri l’evento per riprovare.',
    modify: 'Modifica evento',
    delete: 'Elimina evento',
    date: 'Data',
    location: 'Luogo',
    age: 'Età',
    years: 'anni',
    cost: 'Costo',
    free: 'Gratuito',
    Type:"Tipo"
  },

  // Profile Screen
  profile: {
    title: 'Il tuo profilo',
    balance: 'Il tuo saldo',
    modifyProfile: 'Modifica Profilo',
    whatsappInfo: 'Chiedi informazioni su WhatsApp',
    privacyPolicy: 'Privacy policy',
    logout: 'Logout',
    language: 'Lingua',
    settings: 'Impostazioni',
  },

  // Event Categories
  events: {
    playgroup: 'Playgroup',
    openDay: 'Open Day',
    workshop: 'Laboratorio',
    party: 'Festa',
    educational: 'Educativo',
  },

  // Age Groups
  ages: {
    '0-6': '0-6 anni',
    '3-12': '3-12 anni',
    '6-12': '6-12 anni',
    '0-3': '0-3 anni',
    'all': 'Tutte le età',
    yearsOld: 'ANNI',
    allAges: 'TUTTE LE ETÀ',
  },

  // Locations
  locations: {
    catania: 'Catania',
    tremestieriEtneo: 'Tremestieri Etneo',
    palermo: 'Palermo',
    messina: 'Messina',
  },
};
