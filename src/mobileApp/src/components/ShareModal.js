import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  Alert,
  Linking
} from 'react-native';
import { Ionicons, FontAwesome, MaterialIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import ViewShot from 'react-native-view-shot';
import TicketImage from './TicketImage';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

export default function ShareModal({ 
  visible, 
  onClose, 
  ticket, 
  viewShotRef 
}) {
  const { t } = useTranslation();
  
  const shareOptions = [
    {
      id: 'whatsapp',
      name: t('tickets.shareModal.whatsapp'),
      icon: 'logo-whatsapp',
      color: '#25D366',
      action: () => shareToWhatsApp()
    },
    {
      id: 'facebook',
      name: t('tickets.shareModal.facebook'),
      icon: 'logo-facebook',
      color: '#1877F2',
      action: () => shareToFacebook()
    },
    {
      id: 'instagram',
      name: t('tickets.shareModal.instagram'),
      icon: 'logo-instagram',
      color: '#E4405F',
      action: () => shareToInstagram()
    },
    {
      id: 'twitter',
      name: t('tickets.shareModal.twitter'),
      icon: 'logo-twitter',
      color: '#1DA1F2',
      action: () => shareToTwitter()
    },
    {
      id: 'email',
      name: t('tickets.shareModal.email'),
      icon: 'mail-outline',
      color: '#EA4335',
      action: () => shareToEmail()
    },
    {
      id: 'sms',
      name: t('tickets.shareModal.sms'),
      icon: 'chatbubble-outline',
      color: '#34C759',
      action: () => shareToSMS()
    },
    {
      id: 'copy',
      name: t('tickets.shareModal.copyLink'),
      icon: 'copy-outline',
      color: '#007AFF',
      action: () => copyToClipboard()
    },
    {
      id: 'general',
      name: t('tickets.shareModal.shareImage'),
      icon: 'share-outline',
      color: '#FF9500',
      action: () => shareImage()
    }
  ];

  const generateShareText = () => {
    const eventName = ticket?.nazivEventa || 'Event';
    const date = ticket?.datumEventa ? new Date(ticket.datumEventa).toLocaleDateString('sr-RS') : '';
    const time = ticket?.datumEventa ? new Date(ticket.datumEventa).toLocaleTimeString('sr-RS', { hour: '2-digit', minute: '2-digit' }) : '';
    
    return `🎫 Imam ulaznicu za "${eventName}"! ${date} u ${time}. Vidimo se! #Eventura`;
  };

  const shareToWhatsApp = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      const text = generateShareText();
      
      // Koristimo opštu funkciju za deljenje koja će prikazati sve dostupne aplikacije
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title'),
          UTI: 'public.png'
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju na WhatsApp:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const shareToFacebook = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      
      // Koristimo opštu funkciju za deljenje koja će prikazati sve dostupne aplikacije
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title'),
          UTI: 'public.png'
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju na Facebook:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const shareToInstagram = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      
      // Koristimo opštu funkciju za deljenje koja će prikazati sve dostupne aplikacije
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title'),
          UTI: 'public.png'
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju na Instagram:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const shareToTwitter = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      
      // Koristimo opštu funkciju za deljenje koja će prikazati sve dostupne aplikacije
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title'),
          UTI: 'public.png'
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju na Twitter:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const shareToEmail = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      
      // Koristimo opštu funkciju za deljenje koja će prikazati sve dostupne aplikacije
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title'),
          UTI: 'public.png'
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju preko email-a:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const shareToSMS = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      
      // Koristimo opštu funkciju za deljenje koja će prikazati sve dostupne aplikacije
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title'),
          UTI: 'public.png'
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju preko SMS-a:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const copyToClipboard = async () => {
    const text = generateShareText();
    
    try {
      // Koristimo expo-clipboard koji je već instaliran
      const { Clipboard } = await import('expo-clipboard');
      await Clipboard.setStringAsync(text);
      Alert.alert(t('tickets.shareModal.success'), t('tickets.shareModal.linkCopied'));
    } catch (error) {
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotCopyClipboard'));
    }
  };

  const shareImage = async () => {
    try {
      if (!viewShotRef.current) {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotGenerateImage'));
        return;
      }

      const uri = await viewShotRef.current.capture();
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('tickets.shareModal.title')
        });
      } else {
        Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.sharingNotAvailable'));
      }
    } catch (error) {
      console.error('Greška pri deljenju slike:', error);
      Alert.alert(t('tickets.shareModal.error'), t('tickets.shareModal.cannotShareImage'));
    }
  };

  const handleShareOption = (option) => {
    option.action();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalBackground}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('tickets.shareModal.title')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.shareOptionsContainer}>
            {shareOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={styles.shareOption}
                onPress={() => handleShareOption(option)}
              >
                <View style={[styles.iconContainer, { backgroundColor: option.color }]}>
                  <Ionicons name={option.icon} size={24} color="#fff" />
                </View>
                <Text style={styles.optionText}>{option.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.previewContainer}>
            <Text style={styles.previewTitle}>{t('tickets.shareModal.previewTitle')}</Text>
            <View style={styles.ticketPreview}>
              <ViewShot
                ref={viewShotRef}
                options={{
                  format: 'png',
                  quality: 0.9,
                }}
                style={{ alignItems: 'center' }}
              >
                {ticket && <TicketImage ticket={ticket} />}
              </ViewShot>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 5,
  },
  shareOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  shareOption: {
    alignItems: 'center',
    width: (width - 80) / 4,
    marginBottom: 20,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionText: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  previewContainer: {
    paddingHorizontal: 20,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  ticketPreview: {
    alignItems: 'center',
  },
});
