import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';

export default function HelpScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { theme } = useTheme();

           const faqItems = [
           {
             question: t('help.faq.buyTicket.question'),
             answer: t('help.faq.buyTicket.answer'),
             icon: 'credit-card'
           },
           {
             question: t('help.faq.addMoney.question'),
             answer: t('help.faq.addMoney.answer'),
             icon: 'plus-circle'
           },
           {
             question: t('help.faq.changePassword.question'),
             answer: t('help.faq.changePassword.answer'),
             icon: 'lock'
           },
           {
             question: t('help.faq.findEvents.question'),
             answer: t('help.faq.findEvents.answer'),
             icon: 'map-pin'
           }
         ];

  const handleEmailContact = () => {
    const subject = encodeURIComponent(t('help.contact.emailSubject'));
    Linking.openURL(`mailto:${t('help.contact.email')}?subject=${subject}`);
  };

  return (
    <LinearGradient
      colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <StatusBar style="light" />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}
          >
            <Icon name="arrow-left" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{t('help.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Intro Section */}
          <View style={styles.introSection}>
            <Icon name="help-circle" size={48} color={theme.colors.primary} />
            <Text style={[styles.introTitle, { color: theme.colors.text }]}>
              {t('help.introTitle')}
            </Text>
            <Text style={[styles.introSubtitle, { color: theme.colors.textSecondary }]}>
              {t('help.introSubtitle')}
            </Text>
          </View>

          {/* FAQ Items */}
          <View style={styles.faqSection}>
            {faqItems.map((item, index) => (
              <View 
                key={index} 
                style={[
                  styles.faqItem, 
                  { 
                    backgroundColor: theme.colors.overlay,
                    borderColor: theme.colors.border 
                  }
                ]}
              >
                <View style={styles.faqHeader}>
                  <Icon name={item.icon} size={20} color={theme.colors.primary} />
                  <Text style={[styles.faqQuestion, { color: theme.colors.text }]}>
                    {item.question}
                  </Text>
                </View>
                <Text style={[styles.faqAnswer, { color: theme.colors.textSecondary }]}>
                  {item.answer}
                </Text>
              </View>
            ))}
          </View>

          {/* Contact Section */}
          <View style={[
            styles.contactSection, 
            { backgroundColor: theme.colors.overlay }
          ]}>
            <Icon name="mail" size={32} color={theme.colors.primary} />
            <Text style={[styles.contactTitle, { color: theme.colors.text }]}>
              {t('help.contact.title')}
            </Text>
            <Text style={[styles.contactSubtitle, { color: theme.colors.textSecondary }]}>
              {t('help.contact.subtitle')}
            </Text>
            <TouchableOpacity 
              style={[styles.emailButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleEmailContact}
            >
              <Icon name="mail" size={16} color="white" />
              <Text style={styles.emailButtonText}>{t('help.contact.email')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
    paddingTop: 30,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    paddingTop: 30,
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  introSection: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  introTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  introSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  faqSection: {
    marginBottom: 30,
  },
  faqItem: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  faqQuestion: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 32,
  },
  contactSection: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    marginBottom: 30,
  },
  contactTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  contactSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
  },
  emailButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
