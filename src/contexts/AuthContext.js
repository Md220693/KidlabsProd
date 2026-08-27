import React, { createContext, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ref, get, update } from '@react-native-firebase/database';
import { auth, database } from '../services/firebase';
import OrganizationService from '../services/OrganizationService';
import { User } from '../models/User';
import { getRole, ROLES } from '../constants/accessControl';

const initialState = {
  isAuthenticated: false,
  user: null,
  organization: null,
  subscription: null,
  loading: true,
};

const firstExistingSnapshot = async paths => {
  for (const path of paths) {
    const snapshot = await get(ref(database, path));
    if (snapshot.exists()) {
      return snapshot;
    }
  }

  return null;
};

const AuthActionTypes = {
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_LOADING: 'SET_LOADING',
  RESTORE_SESSION: 'RESTORE_SESSION',
  UPDATE_USER: 'UPDATE_USER',
};

const authReducer = (state, action) => {
  switch (action.type) {
    case AuthActionTypes.LOGIN_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        organization: action.payload.organization || null,
        subscription: action.payload.subscription || null,
        loading: false,
      };
    case AuthActionTypes.LOGOUT:
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        organization: null,
        subscription: null,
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
        organization: action.payload.organization || null,
        subscription: action.payload.subscription || null,
        loading: false,
      };
    case AuthActionTypes.UPDATE_USER:
      return {
        ...state,
        user: action.payload.user,
        organization: action.payload.organization || state.organization,
        subscription: action.payload.subscription || state.subscription,
      };
    default:
      return state;
  }
};

const AuthContext = createContext();

const serializeUser = user => {
  if (!user) return null;
  const plain = { ...user };
  delete plain.getDisplayName;
  delete plain.getInitials;
  return plain;
};

const restoreFromProfile = async (firebaseUser, profile = {}) => {
  const model = new User({
    id: firebaseUser.uid,
    email: firebaseUser.email || profile.email || '',
    ...profile,
  });

  let organization = null;
  let subscription = null;

  if (model.organizerId) {
    organization = await OrganizationService.getOrganization(model.organizerId);
    subscription = await OrganizationService.getOrganizerSubscription(model.organizerId);
  }

  return {
    user: {
      ...model.toPublicObject(),
      role: getRole(model),
      organizerId: model.organizerId || '',
      isAdmin: getRole(model) === ROLES.SUPER_ADMIN,
      getDisplayName: model.getDisplayName.bind(model),
      getInitials: model.getInitials.bind(model),
    },
    organization,
    subscription,
  };
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async firebaseUser => {
      try {
        if (firebaseUser) {
          const snapshot = await firstExistingSnapshot([
            `Users/${firebaseUser.uid}`,
            `users/${firebaseUser.uid}`,
          ]);
          const profile = snapshot ? snapshot.val() || {} : {};
          const session = await restoreFromProfile(firebaseUser, profile);

          await AsyncStorage.setItem('user', JSON.stringify(serializeUser(session.user)));

          dispatch({
            type: AuthActionTypes.RESTORE_SESSION,
            payload: {
              isAuthenticated: true,
              user: session.user,
              organization: session.organization,
              subscription: session.subscription,
            },
          });
          return;
        }

        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          const user = new User(parsed).toPublicObject();
          const organization = parsed.organizerId
            ? await OrganizationService.getOrganization(parsed.organizerId)
            : null;
          const subscription = parsed.organizerId
            ? await OrganizationService.getOrganizerSubscription(parsed.organizerId)
            : null;

          dispatch({
            type: AuthActionTypes.RESTORE_SESSION,
            payload: {
              isAuthenticated: true,
              user: {
                ...user,
                role: getRole(parsed),
                isAdmin: getRole(parsed) === ROLES.SUPER_ADMIN,
                getDisplayName: new User(parsed).getDisplayName.bind(new User(parsed)),
                getInitials: new User(parsed).getInitials.bind(new User(parsed)),
              },
              organization,
              subscription,
            },
          });
        } else {
          dispatch({
            type: AuthActionTypes.SET_LOADING,
            payload: false,
          });
        }
      } catch (error) {
        console.error('Auth restore error:', error);
        dispatch({
          type: AuthActionTypes.SET_LOADING,
          payload: false,
        });
      }
    });

    return unsubscribe;
  }, []);

  const login = async userData => {
    try {
      const userModel = new User(userData);
      const user = {
        ...userModel.toPublicObject(),
        role: getRole(userModel),
        organizerId: userModel.organizerId || '',
        isAdmin: getRole(userModel) === ROLES.SUPER_ADMIN,
        getDisplayName: userModel.getDisplayName.bind(userModel),
        getInitials: userModel.getInitials.bind(userModel),
      };

      const organization = user.organizerId
        ? await OrganizationService.getOrganization(user.organizerId)
        : null;
      const subscription = user.organizerId
        ? await OrganizationService.getOrganizerSubscription(user.organizerId)
        : null;

      await AsyncStorage.setItem('user', JSON.stringify(serializeUser(user)));

      dispatch({
        type: AuthActionTypes.LOGIN_SUCCESS,
        payload: { user, organization, subscription },
      });

      return { success: true };
    } catch (error) {
      console.error('Login storage error:', error);
      return { success: false, message: 'Failed to store login data' };
    }
  };

  const updateUser = async userData => {
    try {
      const userModel = new User(userData);
      const user = {
        ...userModel.toPublicObject(),
        role: getRole(userModel),
        organizerId: userModel.organizerId || '',
        isAdmin: getRole(userModel) === ROLES.SUPER_ADMIN,
        getDisplayName: userModel.getDisplayName.bind(userModel),
        getInitials: userModel.getInitials.bind(userModel),
      };

      if (userModel.id) {
        await update(ref(database, `Users/${userModel.id}`), {
          ...userModel.toFirebaseObject(),
          lastUpdated: new Date().toISOString(),
        });
      }

      await AsyncStorage.setItem('user', JSON.stringify(serializeUser(user)));

      const organization = user.organizerId
        ? await OrganizationService.getOrganization(user.organizerId)
        : null;
      const subscription = user.organizerId
        ? await OrganizationService.getOrganizerSubscription(user.organizerId)
        : null;

      dispatch({
        type: AuthActionTypes.UPDATE_USER,
        payload: { user, organization, subscription },
      });

      return { success: true };
    } catch (error) {
      console.error('Update user error:', error);
      return { success: false, message: 'Failed to update user data' };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('user');
      await auth().signOut();
      dispatch({ type: AuthActionTypes.LOGOUT });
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

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
