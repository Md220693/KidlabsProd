import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { initPaymentSheet, presentPaymentSheet } from '@stripe/stripe-react-native';
import { STRIPE_FUNCTIONS_REGION, STRIPE_MERCHANT_NAME } from '../constants/stripeConfig';
import OrganizationService from './OrganizationService';
import { getRole, ROLES } from '../constants/accessControl';

const functionsInstance = getFunctions(undefined, STRIPE_FUNCTIONS_REGION);
const callable = name => httpsCallable(functionsInstance, name);

class SubscriptionService {
  static async startPaidPlan(user, planKey) {
    if (!user?.id) {
      return { success: false, message: 'You must be signed in.' };
    }

    if (planKey === 'free') {
      return OrganizationService.changePlan(user, 'free', user.organizerId);
    }

    try {
      const createPayment = callable('createSubscriptionPayment');
      const response = await createPayment({
        planKey,
        organizerId: user.organizerId,
      });
      const data = response.data || {};

      if (!data.paymentIntentClientSecret) {
        return { success: false, message: data.message || 'Could not start Stripe payment.' };
      }

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: STRIPE_MERCHANT_NAME,
        customerId: data.customerId,
        customerEphemeralKeySecret: data.ephemeralKey,
        paymentIntentClientSecret: data.paymentIntentClientSecret,
        allowsDelayedPaymentMethods: false,
      });

      if (initError) {
        return { success: false, message: initError.message };
      }

      const { error: presentError } = await presentPaymentSheet();
      if (presentError) {
        if (presentError.code === 'Canceled') {
          return { success: false, cancelled: true, message: 'Payment cancelled.' };
        }
        return { success: false, message: presentError.message };
      }

      const refresh = callable('refreshSubscription');
      await refresh({ organizerId: user.organizerId, subscriptionId: data.subscriptionId }).catch(() => {});

      return { success: true, message: 'Subscription updated.' };
    } catch (error) {
      console.error('Stripe subscription error:', error);
      return {
        success: false,
        message: error.message || 'Payment failed. Check Cloud Functions and Stripe keys.',
      };
    }
  }

  static async cancelToFree(user) {
    if (getRole(user) === ROLES.SUPER_ADMIN) {
      return OrganizationService.changePlan(user, 'free', user.organizerId);
    }

    try {
      const cancel = callable('cancelSubscription');
      await cancel({ organizerId: user.organizerId });
      return { success: true, message: 'Plan set to Free.' };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Could not cancel the Stripe subscription.',
      };
    }
  }
}

export default SubscriptionService;
