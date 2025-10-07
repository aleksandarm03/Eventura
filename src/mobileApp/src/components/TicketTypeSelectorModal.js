import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, FlatList, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from "react-i18next";

// ticketTypes: [{ tip: string, cena: number, kolicina: number }]
export default function TicketTypeSelectorModal({ visible, onClose, ticketTypes, onConfirm }) {
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedQty, setSelectedQty] = useState(1);
  const [expandedTypes, setExpandedTypes] = useState({});
  const { t } = useTranslation();

  const handleToggleType = (tip) => {
    setExpandedTypes(prev => ({
      ...prev,
      [tip]: !prev[tip]
    }));
  };

  const handleSelectTicket = (ticket) => {
    setSelectedTicket(ticket);
    setSelectedQty(1);
  };

  const handleQtyChange = (delta) => {
    if (!selectedTicket) return;
    const max = selectedTicket.kolicina - (selectedTicket.brKupljenihKarata || 0);
    setSelectedQty((prev) => {
      let next = prev + delta;
      if (next < 1) next = 1;
      if (next > max) next = max;
      return next;
    });
  };

  const handleConfirm = () => {
    if (selectedTicket && selectedQty > 0) {
      onConfirm({ 
        tip: selectedTicket.tip, 
        cena: selectedTicket.cena, 
        kolicina: selectedQty,
        ticketType: selectedTicket.ticketType, // 'bundle' ili 'daily'
        dan: selectedTicket.dan, // za dnevne karte
        datum: selectedTicket.datum // za dnevne karte
      });
      setSelectedTicket(null);
      setSelectedQty(1);
    }
  };

  const handleClose = () => {
    setSelectedTicket(null);
    setSelectedQty(1);
    setExpandedTypes({});
    onClose();
  };

  // Funkcija za formatiranje datuma u dd.mm.yyyy format
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      
      return `${day}.${month}.${year}`;
    } catch (error) {
      return dateStr;
    }
  };

  // Funkcija za renderovanje tipa ulaznice sa expandable sekcijom
  const renderTicketType = ({ item }) => {
    if (!item || !item.tip) {
      return null;
    }
    
    const isExpanded = expandedTypes[item.tip] || false;
    const availableTickets = [];

    // Dodaj Bundle kartu ako postoji i ako je aktivna
    if (item.bundle && item.bundle.aktivna !== false) {
      availableTickets.push({
        ...item.bundle,
        tip: item.tip,
        ticketType: 'bundle',
        tipName: 'Bundle karta',
        description: t('ticket-type-modal.whole-event')
      });
    }

                // Dodaj Dnevne karte ako postoje i ako su aktivne
            if (item.daily && item.daily.length > 0) {
              item.daily.forEach((dailyTicket, index) => {
                // Dodaj samo ako je karta aktivna
                if (dailyTicket.aktivna !== false) {
                  availableTickets.push({
                    ...dailyTicket,
                    tip: item.tip,
                    ticketType: 'daily',
                    tipName: `${t('ticket-type-modal.day')} ${dailyTicket.dan}`,
                    dan: dailyTicket.dan,
                    datum: dailyTicket.datum,
                    formattedDatum: formatDate(dailyTicket.datum)
                  });
                }
              });
            }

    // Ako nema ni bundle ni daily, koristi staru logiku
    if (availableTickets.length === 0) {
      if (item.cena !== null && item.cena !== undefined && item.kolicina !== null && item.kolicina !== undefined) {
        availableTickets.push({
          tip: item.tip,
          cena: Number(item.cena) || 0,
          kolicina: item.kolicina,
          brKupljenihKarata: item.brKupljenihKarata || 0,
          ticketType: 'legacy',
          tipName: item.tip
        });
      }
    }

    // Ako nema dostupnih ulaznica, ne prikazuj tip
    if (availableTickets.length === 0) {
      return null;
    }
    
    return (
      <View key={item.tip} style={styles.typeContainer}>
        {/* Header za tip ulaznice */}
        <TouchableOpacity
          style={styles.typeHeader}
          onPress={() => handleToggleType(item.tip)}
        >
          <Text style={styles.typeName}>{item.tip}</Text>
          <View style={styles.typeHeaderRight}>
            <Text style={styles.typeCount}>
              {availableTickets.length} {availableTickets.length === 1 ? t('ticket-type-modal.option') : t('ticket-type-modal.options')}
            </Text>
            <Ionicons 
              name={isExpanded ? "chevron-up" : "chevron-down"} 
              size={20} 
              color="#0f3460" 
            />
          </View>
        </TouchableOpacity>

        {/* Expandable sadržaj */}
        {isExpanded && (
          <View style={styles.expandedContent}>
            {availableTickets.map((ticket, index) => {
              const isAvailable = (ticket.kolicina - (ticket.brKupljenihKarata || 0)) > 0;
              const isSelected = selectedTicket && 
                selectedTicket.tip === ticket.tip && 
                selectedTicket.ticketType === ticket.ticketType &&
                selectedTicket.dan === ticket.dan;

              return (
                <TouchableOpacity
                  key={`${ticket.tip}-${ticket.ticketType}-${ticket.dan || index}`}
                  style={[
                    styles.ticketRow,
                    isSelected && styles.ticketRowSelected,
                    !isAvailable && styles.ticketRowDisabled,
                  ]}
                  disabled={!isAvailable}
                  onPress={() => handleSelectTicket(ticket)}
                >
                  <View style={styles.ticketInfo}>
                    <Text style={styles.ticketTypeName}>{ticket.tipName}</Text>
                    {ticket.description && (
                      <Text style={styles.ticketDescription}>{ticket.description}</Text>
                    )}
                    {ticket.formattedDatum && (
                      <Text style={styles.ticketDate}>{ticket.formattedDatum}</Text>
                    )}
                  </View>
                  <View style={styles.ticketDetails}>
                    {ticket.cena === 0 || ticket.cena === null || ticket.cena === undefined ? (
                      <Text style={styles.ticketKolicinaFree}>
                        {t('ticket-type-modal.quantity')}: {ticket.kolicina - (ticket.brKupljenihKarata || 0)}
                      </Text>
                    ) : (
                      <>
                        <Text style={styles.ticketCena}>{ticket.cena} RSD</Text>
                        <Text style={styles.ticketKolicina}>
                          {t('ticket-type-modal.available')}: {ticket.kolicina - (ticket.brKupljenihKarata || 0)}
                        </Text>
                      </>
                    )}
                  </View>
                  {!isAvailable && (
                    <Ionicons name="close-circle" size={20} color="#e53935" style={{ marginLeft: 8 }} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.modalWrap}>
          <Text style={styles.title}>{t('ticket-type-modal.select-type')}</Text>
          
          <ScrollView style={{ maxHeight: 350, marginBottom: 16 }} showsVerticalScrollIndicator={false}>
            {ticketTypes && ticketTypes.length > 0 ? (
              ticketTypes
                .map((item, index) => renderTicketType({ item, index }))
                .filter(Boolean) // Filtriraj null vrednosti
            ) : (
              <View style={styles.noTicketsContainer}>
                <Text style={styles.noTicketsText}>{t('ticket-type-modal.no-available-tickets')}</Text>
              </View>
            )}
          </ScrollView>

          {selectedTicket && (
            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>{t('ticket-type-modal.quantity')}:</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => handleQtyChange(-1)}
                disabled={selectedQty <= 1}
              >
                <Ionicons name="remove-circle" size={28} color={selectedQty <= 1 ? '#ccc' : '#0f3460'} />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{selectedQty}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => handleQtyChange(1)}
                disabled={selectedQty >= (selectedTicket.kolicina - (selectedTicket.brKupljenihKarata || 0))}
              >
                <Ionicons name="add-circle" size={28} color={selectedQty >= (selectedTicket.kolicina - (selectedTicket.brKupljenihKarata || 0)) ? '#ccc' : '#0f3460'} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
              <Text style={styles.cancelBtnText}>{t('ticket-type-modal.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, (!selectedTicket || (selectedTicket.kolicina - (selectedTicket.brKupljenihKarata || 0)) === 0) && { backgroundColor: '#ccc' }]}
              onPress={handleConfirm}
              disabled={!selectedTicket || (selectedTicket.kolicina - (selectedTicket.brKupljenihKarata || 0)) === 0}
            >
              <Text style={styles.confirmBtnText}>{t('ticket-type-modal.add-to-cart')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalWrap: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 24,
    width: '90%',
    maxWidth: 450,
    alignItems: 'stretch',
    elevation: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#16213e',
    marginBottom: 20,
    textAlign: 'center',
  },
  typeContainer: {
    marginBottom: 12,
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  typeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f7f7fa',
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
  },
  typeName: {
    fontWeight: 'bold',
    color: '#1a1a2e',
    fontSize: 16,
    flex: 1,
  },
  typeHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  typeCount: {
    color: '#888',
    fontSize: 11,
    marginRight: 8,
    fontStyle: 'italic',
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  expandedContent: {
    backgroundColor: '#fafafa',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    padding: 12,
  },
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#eee',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  ticketRowSelected: {
    borderColor: '#0f3460',
    backgroundColor: '#e3e8f7',
    elevation: 2,
    shadowColor: '#0f3460',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  ticketRowDisabled: {
    opacity: 0.5,
    backgroundColor: '#f5f5f5',
  },
  ticketInfo: {
    flex: 1,
    marginRight: 8,
  },
  ticketTypeName: {
    fontWeight: 'bold',
    color: '#1a1a2e',
    fontSize: 14,
  },
  ticketDate: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
  },
  ticketDescription: {
    color: '#0f3460',
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  ticketDetails: {
    alignItems: 'flex-end',
    marginLeft: 8,
    minWidth: 100,
  },
  ticketCena: {
    color: '#0f3460',
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'right',
  },
  ticketKolicina: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'right',
  },
  ticketKolicinaFree: {
    color: '#0f3460',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
    textAlign: 'right',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  qtyLabel: {
    fontSize: 16,
    color: '#16213e',
    marginRight: 12,
    fontWeight: '600',
  },
  qtyBtn: {
    padding: 8,
    borderRadius: 20,
  },
  qtyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 16,
    color: '#0f3460',
    minWidth: 30,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  cancelBtn: {
    backgroundColor: '#eee',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flex: 0.48,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#0f3460',
    fontWeight: 'bold',
    fontSize: 15,
    textAlign: 'center',
  },
  confirmBtn: {
    backgroundColor: '#ff9800',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flex: 0.48,
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
    textAlign: 'center',
  },
  noTicketsContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noTicketsText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
}); 