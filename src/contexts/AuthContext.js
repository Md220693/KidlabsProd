import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ref, get, set, update } from '@react-native-firebase/database';
import { database } from '../services/firebase';
import AuthCompatibility from '../services/AuthCompatibility';

// User model
export class User {
  constructor(data = {}) {
    this.id = data.id || '';
    this.email = data.email || '';
    this.name = data.name || '';
    this.phone = data.phone || '';
    this.profileImage = data.profileImage || '';
    this.city = data.city || '';
    this.isAdmin = data.isAdmin || false;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.lastLoginAt = data.lastLoginAt || new Date().toISOString();
  }

  /**
   * Get user display name
   * @returns {string} - Display name
   */
  getDisplayName() {
    return this.name || this.email.split('@')[0] || 'User';
  }

  /**
   * Get user initials for avatar
   * @returns {string} - User initials
   */
  getInitials() {
    if (this.name) {
      return this.name.split(' ').map(n => n[0]).join('')?.toUpperCase().substring(0, 2);
    }
    return this.email[0]?.toUpperCase() || 'U';
  }

  /**
   * Convert to Firebase-ready object
   * @returns {Object} - Firebase data object
   */
  toFirebaseObject() {
    return {
      email: this.email,
      name: this.name,
      phone: this.phone,
      profileImage: this.profileImage,
      city: this.city,
      isAdmin: this.isAdmin,
      createdAt: this.createdAt,
      lastLoginAt: this.lastLoginAt
    };
  }
}

// Initial state
const initialState = {
  isAuthenticated: false,
  user: null,
  loading: true,
};

// Action types
const AuthActionTypes = {
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_LOADING: 'SET_LOADING',
  RESTORE_SESSION: 'RESTORE_SESSION',
  UPDATE_USER: 'UPDATE_USER',
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AuthActionTypes.LOGIN_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload,
        loading: false,
      };
    case AuthActionTypes.LOGOUT:
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        loading: false,
      };
    case AuthActionTypes.SET_LOADING:
      return {
        ...state,
        loading: action.payload,
      };
    case AuthActionTypes.RESTORE_SESSION:
      return {
        ...state,
        isAuthenticated: action.payload.isAuthenticated,
        user: action.payload.user,
        loading: false,
      };
    case AuthActionTypes.UPDATE_USER:
      return {
        ...state,
        user: action.payload,
      };
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Restore session on app start
  useEffect(() => {
    restoreSession();
  }, []);

  // Migrate old sessions on app start
  useEffect(() => {
    AuthCompatibility.migrateSession();
  }, []);

  /**
   * Restore user session from AsyncStorage
   */
  const restoreSession = async () => {
    try {
      // Check for existing admin session first (backward compatibility)
      const adminData = await AsyncStorage.getItem('adminUser');
      if (adminData) {
        const admin = JSON.parse(adminData);
        const user = new User({
          id: 'admin',
          email: admin.email,
          name: admin.name || admin.email.split('@')[0],
          isAdmin: true,
          loginTime: admin.loginTime
        });
        
        dispatch({
          type: AuthActionTypes.RESTORE_SESSION,
          payload: {
            isAuthenticated: true,
            user: user,
          },
        });
        return;
      }

      // Check for new user session
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        dispatch({
          type: AuthActionTypes.RESTORE_SESSION,
          payload: {
            isAuthenticated: true,
            user: new User(user),
          },
        });
      } else {
        dispatch({
          type: AuthActionTypes.SET_LOADING,
          payload: false,
        });
      }
    } catch (error) {
      console.error('Session restore error:', error);
      dispatch({
        type: AuthActionTypes.SET_LOADING,
        payload: false,
      });
    }
  };

  /**
   * Login user and store session
   * @param {Object} userData - User data
   */
  const login = async (userData) => {
    try {
      const user = new User(userData);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      // Update last login in Firebase
      if (userData.id) {
        await updateLastLogin(userData.id);
      }

      dispatch({
        type: AuthActionTypes.LOGIN_SUCCESS,
        payload: user,
      });

      return { success: true };
    } catch (error) {
      console.error('Login storage error:', error);
      return { success: false, message: 'Failed to store login data' };
    }
  };

  /**
   * Update user data in context and storage
   * @param {Object} userData - Updated user data
   */
  const updateUser = async (userData) => {
    try {
      const user = new User(userData);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      dispatch({
        type: AuthActionTypes.UPDATE_USER,
        payload: user,
      });

      return { success: true };
    } catch (error) {
      console.error('Update user error:', error);
      return { success: false, message: 'Failed to update user data' };
    }
  };

  /**
   * Update last login time
   * @param {string} userId - User ID
   */
  const updateLastLogin = async (userId) => {
    try {
      const userRef = ref(database, `Users/${userId}`);
      await update(userRef, {
        lastLoginAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Update last login error:', error);
    }
  };

  /**
   * Logout user and clear session
   */
  const logout = async () => {
    try {
      await AsyncStorage.removeItem('user');
      dispatch({
        type: AuthActionTypes.LOGOUT,
      });
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, message: 'Failed to logout' };
    }
  };

  const value = {
    ...state,
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
