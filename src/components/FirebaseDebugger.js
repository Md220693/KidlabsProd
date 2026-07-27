import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS } from '../constants/theme';
import FirebaseFix from '../services/FirebaseFix';
import FirebaseConnectionTest from '../services/FirebaseConnectionTest';
const FirebaseDebugger = ({ visible = false, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [testResults, setTestResults] = useState(null);

  useEffect(() => {
    if (visible) {
      runInitialDiagnostics();
    }
  }, [visible]);

  const runInitialDiagnostics = async () => {
    setLoading(true);
    try {
      const diagnostics = await FirebaseConnectionTest.runDiagnostics();
      setTestResults(diagnostics);
    } catch (error) {
      console.error('Initial diagnostics failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const runFirebaseFix = async () => {
    setLoading(true);
    try {
      const fixReport = await FirebaseFix.generateTroubleshootingReport();
      setReport(fixReport);
      
      if (fixReport.fixResults.success) {
        Alert.alert(
          'Success! 🎉',
          'Firebase connection has been fixed. Please restart the app to ensure all changes take effect.',
          [
            { text: 'OK', onPress: onClose }
          ]
        );
      } else {
        Alert.alert(
          'Issues Found',
          'Some issues were detected. Please review the report and follow the recommendations.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      Alert.alert('Error', `Fix process failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const renderStatusIcon = (success) => {
    return (
      <Icon 
        name={success ? 'check-circle' : 'error'} 
        size={20} 
        color={success ? COLORS.success : COLORS.error} 
      />
    );
  };

  const renderTestResults = () => {
    if (!testResults) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Connection Test Results</Text>
        
        <View style={styles.resultItem}>
          {renderStatusIcon(testResults.firebaseResults?.appInitialized)}
          <Text style={styles.resultText}>App Initialized</Text>
        </View>
        
        <View style={styles.resultItem}>
          {renderStatusIcon(testResults.firebaseResults?.databaseConnected)}
          <Text style={styles.resultText}>Database Connected</Text>
        </View>
        
        <View style={styles.resultItem}>
          {renderStatusIcon(testResults.firebaseResults?.canReadData)}
          <Text style={styles.resultText}>Can Read Data</Text>
        </View>
        
        <View style={styles.resultItem}>
          {renderStatusIcon(testResults.networkConnected)}
          <Text style={styles.resultText}>Network Connected</Text>
        </View>

        {testResults.firebaseResults?.errors?.length > 0 && (
          <View style={styles.errorSection}>
            <Text style={styles.errorTitle}>Errors:</Text>
            {testResults.firebaseResults.errors.map((error, index) => (
              <Text key={index} style={styles.errorText}>• {error}</Text>
            ))}
          </View>
        )}

        {testResults.firebaseResults?.warnings?.length > 0 && (
          <View style={styles.warningSection}>
            <Text style={styles.warningTitle}>Warnings:</Text>
            {testResults.firebaseResults.warnings.map((warning, index) => (
              <Text key={index} style={styles.warningText}>• {warning}</Text>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderFixReport = () => {
    if (!report) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fix Report</Text>
        
        <View style={styles.resultItem}>
          {renderStatusIcon(report.fixResults.success)}
          <Text style={styles.resultText}>
            Overall Status: {report.fixResults.success ? 'Fixed' : 'Issues Found'}
          </Text>
        </View>

        {report.fixResults.steps.length > 0 && (
          <View style={styles.stepsSection}>
            <Text style={styles.stepsTitle}>Steps Completed:</Text>
            {report.fixResults.steps.map((step, index) => (
              <Text key={index} style={styles.stepText}>{step}</Text>
            ))}
          </View>
        )}

        {report.actionItems.length > 0 && (
          <View style={styles.actionSection}>
            <Text style={styles.actionTitle}>Action Items:</Text>
            {report.actionItems.map((action, index) => (
              <Text key={index} style={styles.actionText}>{action}</Text>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderDatabaseRules = () => {
    if (!report?.suggestedRules) return null;

    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Suggested Database Rules</Text>
        <Text style={styles.rulesText}>
          Copy these rules to your Firebase Console → Database → Rules:
        </Text>
        <View style={styles.codeBlock}>
          <Text style={styles.codeText}>
            {JSON.stringify(report.suggestedRules, null, 2)}
          </Text>
        </View>
      </View>
    );
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Firebase Debugger</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Running diagnostics...</Text>
            </View>
          )}

          {!loading && (
            <>
              {renderTestResults()}
              {renderFixReport()}
              {renderDatabaseRules()}
            </>
          )}
        </ScrollView>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.button, styles.fixButton]} 
            onPress={runFirebaseFix}
            disabled={loading}
          >
            <Icon name="build" size={20} color={COLORS.white} />
            <Text style={styles.buttonText}>Run Fix</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.testButton]} 
            onPress={runInitialDiagnostics}
            disabled={loading}
          >
            <Icon name="refresh" size={20} color={COLORS.white} />
            <Text style={styles.buttonText}>Retest</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  container: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    width: '90%',
    maxHeight: '80%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.primary,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: "Poppins-Regular",
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  resultText: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
  },
  errorSection: {
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    backgroundColor: '#ffebee',
    borderRadius: BORDER_RADIUS.sm,
  },
  errorTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    color: COLORS.error,
    marginBottom: SPACING.xs,
  },
  errorText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.error,
    marginBottom: 2,
  },
  warningSection: {
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    backgroundColor: '#fff3e0',
    borderRadius: BORDER_RADIUS.sm,
  },
  warningTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    color: COLORS.warning,
    marginBottom: SPACING.xs,
  },
  warningText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.warning,
    marginBottom: 2,
  },
  stepsSection: {
    marginTop: SPACING.sm,
  },
  stepsTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    color: COLORS.success,
    marginBottom: SPACING.xs,
  },
  stepText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
    marginBottom: 2,
  },
  actionSection: {
    marginTop: SPACING.sm,
  },
  actionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  actionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
    marginBottom: 2,
  },
  rulesText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Light',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  codeBlock: {
    backgroundColor: '#f5f5f5',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  codeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'monospace',
    color: COLORS.text,
  },
  actions: {
    flexDirection: 'row',
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  fixButton: {
    backgroundColor: COLORS.primary,
  },
  testButton: {
    backgroundColor: COLORS.success,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
  },
});

export default FirebaseDebugger;
