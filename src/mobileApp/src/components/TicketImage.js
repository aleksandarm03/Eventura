import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function TicketImage({ ticket }) {
  // Dodaj validaciju da li ticket objekat postoji
  if (!ticket) {
    return (
      <View style={styles.container}>
        <Text style={{ padding: 20, textAlign: 'center' }}>Karta nije dostupna</Text>
      </View>
    );
  }
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('sr-RS', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('sr-RS', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTicketDate = (ticket) => {
    // Za bundle karte - prikaži opseg datuma
    if (ticket.ticketCategory === 'bundle' || ticket.TicketCategory === 'bundle') {
      const eventData = ticket.eventData || {};
      const datumOd = eventData.datumOd || eventData.DatumOd;
      const datumDo = eventData.datumDo || eventData.DatumDo;
      if (datumOd && datumDo) {
        return `${formatDate(datumOd)} - ${formatDate(datumDo)}`;
      }
      if (ticket.datumEventa && ticket.datum) {
        const startDate = formatDate(ticket.datumEventa);
        const endDate = formatDate(ticket.datum);
        return `${startDate} - ${endDate}`;
      }
      return formatDate(ticket.datumEventa);
    }
    // Za dnevne karte - prikaži specifični datum za koji važi
    if (ticket.ticketCategory === 'daily' || ticket.TicketCategory === 'daily') {
      if (ticket.datum) {
        return formatDate(ticket.datum);
      }
      // Fallback na datum događaja
      return formatDate(ticket.datumEventa);
    }
    // Za ostale karte - prikaži datum događaja
    return formatDate(ticket.datumEventa);
  };

  const getTicketTypeColor = (tipKarte) => {
    switch (tipKarte?.toUpperCase()) {
      case 'VIP':
        return '#FFD700';
      case 'PREMIUM':
        return '#E91E63';
      case 'REGULAR':
        return '#2196F3';
      default:
        return '#4CAF50';
    }
  };

  const getShortQrCode = (qrKod) => {
    if (!qrKod) return 'N/A';
    
    try {
      const parsed = JSON.parse(qrKod);
      if (parsed.qrKod) {
        return parsed.qrKod.substring(0, 12) + '...';
      }
    } catch (e) {
      return qrKod.length > 12 ? qrKod.substring(0, 12) + '...' : qrKod;
    }
    
    return qrKod.length > 12 ? qrKod.substring(0, 12) + '...' : qrKod;
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0f3460', '#16213e']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>EVENTURA</Text>
        <Text style={styles.headerSubtitle}>Ulaznica</Text>
      </LinearGradient>

      <View style={styles.content}>
        {/* Event Info */}
        <View style={styles.eventSection}>
          <Text style={styles.eventTitle}>
            {ticket.nazivEventa || 'Lokacija nije određena'}
          </Text>
          <View style={[styles.ticketTypeBadge, { backgroundColor: getTicketTypeColor(ticket.tipKarte) }]}>
            <Text style={styles.ticketTypeText}>{ticket.tipKarte || 'REGULAR'}</Text>
          </View>
        </View>

        {/* Details */}
        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Datum:</Text>
            <Text style={styles.detailValue}>
              {formatTicketDate(ticket)}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Lokacija:</Text>
            <Text style={styles.detailValue}>
              {ticket.gradEventa || 'Lokacija nije određena'}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Cena:</Text>
            <Text style={styles.detailValue}>{ticket.cena} RSD</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>QR Kod:</Text>
            <Text style={styles.detailValue}>{getShortQrCode(ticket.qrKod)}</Text>
          </View>
        </View>

        {/* QR Code */}
        <View style={styles.qrSection}>
          <Text style={styles.qrTitle}>Skenirajte za ulazak</Text>
          <View style={styles.qrContainer}>
            <QRCode
              value={ticket.qrKod}
              size={200}
              color="#0f3460"
              backgroundColor="#fff"
            />
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Ova ulaznica je važeća samo za navedeni event
          </Text>
          <Text style={styles.footerText}>
            © 2025 Eventura - Sva prava zadržana
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width - 40,
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  content: {
    padding: 20,
  },
  eventSection: {
    marginBottom: 20,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a2e',
    marginBottom: 10,
    textAlign: 'center',
  },
  ticketTypeBadge: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 15,
  },
  ticketTypeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  detailsSection: {
    marginBottom: 25,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    flex: 2,
    textAlign: 'right',
  },
  qrSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  qrContainer: {
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  footer: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 15,
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 3,
  },
}); 