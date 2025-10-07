EventTickets.jsx

import React, { useState, useEffect } from 'react';
import {
  TextField,
  Typography,
  Paper,
  FormControlLabel,
  Switch,
  Box,
  Tabs,
  Tab,
  Divider,
  Alert,
  Card,
  CardContent,
  Grid,
  Snackbar,
  Badge,
  IconButton,
  Tooltip
} from '@mui/material';
import { ErrorOutline, Warning } from '@mui/icons-material';

import { useTranslation } from "react-i18next"

import './styles/EventTickets.css';

export default function EventTickets({ tickets, onChange, errors, eventDates = [] }) {
  const { t } = useTranslation()
  
  // Konstante za tipove karata koje se čuvaju u bazi
  const TICKET_TYPE_CONSTANTS = {
    FREE: 'BESPLATNA',
    REGULAR: 'REGULAR', 
    VIP: 'VIP'
  };
  
  const TICKET_TYPES = [
    { 
      tip: TICKET_TYPE_CONSTANTS.FREE, 
      displayName: t('create_event.form.tickets.ticket_types.free'), 
      color: '#66bb6a' 
    },
    { 
      tip: TICKET_TYPE_CONSTANTS.REGULAR, 
      displayName: t('create_event.form.tickets.ticket_types.regular'), 
      color: '#42a5f5' 
    },
    { 
      tip: TICKET_TYPE_CONSTANTS.VIP, 
      displayName: t('create_event.form.tickets.ticket_types.vip'), 
      color: '#ffd700' 
    }
  ];

  const [activeTab, setActiveTab] = useState(0);
  const [showErrorSnackbar, setShowErrorSnackbar] = useState(false);
  const [showLimitTooltip, setShowLimitTooltip] = useState(false);
  const [customTicketName, setCustomTicketName] = useState('');
  const [showCustomTicketFields, setShowCustomTicketFields] = useState(false);

  // Provera da li je događaj jednodnevni
  const isSingleDayEvent = eventDates && eventDates.length === 1;

  // Efekat za praćenje unosa naziva custom karte
  useEffect(() => {
    if (customTicketName.trim().length > 0 && isValidCustomName(customTicketName)) {
      setShowCustomTicketFields(true);
    } else {
      setShowCustomTicketFields(false);
      // Ukloni custom kartu iz tickets liste ako je postojala
      const currentCustomType = getCustomTicketType();
      if (currentCustomType) {
        const updatedTickets = tickets.filter(ticket => {
          // Ukloni karte koje imaju isti naziv kao trenutni custom tip
          // ili koje nisu u predefinisanim tipovima
          const isPredefined = Object.values(TICKET_TYPE_CONSTANTS).includes(ticket.tip);
          return isPredefined || ticket.tip !== currentCustomType;
        });
        if (updatedTickets.length !== tickets.length) {
          onChange(updatedTickets);
        }
      }
    }
  }, [customTicketName]);

  // Funkcija za proveru da li postoje greške
  const hasErrors = () => {
    return Object.keys(errors).length > 0;
  };

  // Funkcija za prikaz grešaka u snackbar-u
  const showErrors = () => {
    if (hasErrors()) {
      setShowErrorSnackbar(true);
    }
  };

  // Funkcija za zatvaranje snackbar-a
  const handleCloseSnackbar = () => {
    setShowErrorSnackbar(false);
  };

  // Funkcija za proveru limita karaktera
  const handleKeyDown = (e, maxLength) => {
    const currentLength = e.target.value.length;
    if (currentLength >= maxLength && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
      e.preventDefault();
      setShowLimitTooltip(true);
      setTimeout(() => setShowLimitTooltip(false), 2000);
    }
  };

  // Automatski prikaz grešaka kada se promene
  useEffect(() => {
    if (hasErrors()) {
      // Automatski prikaži greške nakon 2 sekunde
      const timer = setTimeout(() => {
        setShowErrorSnackbar(true);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [errors]);

  // Generisanje dana na osnovu eventDates
  const generateDays = () => {
    if (!eventDates || eventDates.length === 0) return [];
    return eventDates.map((date, index) => ({
      dan: index + 1,
      datum: date,
      label: `${t('create_event.form.tickets.day')} ${index + 1} (${new Date(date).toLocaleDateString('sr-RS')})`
    }));
  };

  const days = generateDays();

  const getTicketData = (tip, danDogadjaja = null) => {
    if (isSingleDayEvent) {
      // Za jednodnevne događaje, traži dnevnu kartu (jer nema bundle)
      return tickets.find(t => t.tip === tip && t.dnevneKarte?.length > 0);
    } else if (danDogadjaja === 'daily') {
      // Traži dnevnu kartu (prvu, jer su sve iste)
      return tickets.find(t => t.tip === tip && t.dnevneKarte?.length > 0);
    } else if (danDogadjaja) {
      // Traži dnevnu kartu za specifičan dan
      return tickets.find(t => t.tip === tip && t.dnevneKarte?.some(dk => dk.dan === danDogadjaja));
    } else {
      // Traži BUNDLE kartu
      return tickets.find(t => t.tip === tip && t.bundleKarta);
    }
  };

  // Funkcija za dobijanje custom tip-a
  const getCustomTicketType = () => {
    if (!customTicketName.trim()) return null;
    return customTicketName.trim();
  };

  // Funkcija za validaciju custom imena
  const isValidCustomName = (name) => {
    if (!name || !name.trim()) return false;
    const trimmedName = name.trim().toUpperCase();
    const reservedNames = ['BESPLATNA', 'FREE', 'REGULAR', 'VIP'];
    return !reservedNames.includes(trimmedName);
  };

  const handleToggle = (tip, enabled, danDogadjaja = null) => {
    if (enabled) {
      if (isSingleDayEvent || danDogadjaja === 'daily') {
        // Za jednodnevne događaje ili dnevne karte za sve dane
        const existingTicket = tickets.find(t => t.tip === tip);
        if (existingTicket) {
          // Dodaj dnevne karte za sve dane u postojeći tip
          const updatedTickets = tickets.map(ticket => {
            if (ticket.tip === tip) {
              const newDnevneKarte = days.map(day => ({
                dan: day.dan,
                datum: day.datum,
                cena: tip === TICKET_TYPE_CONSTANTS.FREE ? 0 : 0,
                kolicina: 0,
                brKupljenihKarata: 0
              }));
              return {
                ...ticket,
                dnevneKarte: newDnevneKarte,
                bundleKarta: null // Osiguraj da bundle karta nije aktivna
              };
            }
            return ticket;
          });
          onChange(updatedTickets);
        } else {
          // Kreiraj novi tip sa dnevnim kartama za sve dane
          const newTicket = {
            tip,
            bundleKarta: null,
            dnevneKarte: days.map(day => ({
              dan: day.dan,
              datum: day.datum,
              cena: tip === TICKET_TYPE_CONSTANTS.FREE ? 0 : 0,
              kolicina: 0,
              brKupljenihKarata: 0
            }))
          };
          onChange([...tickets, newTicket]);
        }
      } else if (danDogadjaja) {
        // Aktiviraj dnevnu kartu za specifičan dan
        const existingTicket = tickets.find(t => t.tip === tip);
        if (existingTicket) {
          // Dodaj dnevnu kartu u postojeći tip
          const updatedTickets = tickets.map(ticket => {
            if (ticket.tip === tip) {
              const newDnevnaKarta = {
                dan: danDogadjaja,
                datum: eventDates[danDogadjaja - 1],
                cena: tip === TICKET_TYPE_CONSTANTS.FREE ? 0 : 0,
                kolicina: 0,
                brKupljenihKarata: 0
              };
              return {
                ...ticket,
                dnevneKarte: [...(ticket.dnevneKarte || []), newDnevnaKarta]
              };
            }
            return ticket;
          });
          onChange(updatedTickets);
        } else {
          // Kreiraj novi tip sa dnevnom kartom
          const newTicket = {
            tip,
            bundleKarta: null,
            dnevneKarte: [{
              dan: danDogadjaja,
              datum: eventDates[danDogadjaja - 1],
              cena: tip === TICKET_TYPE_CONSTANTS.FREE ? 0 : 0,
              kolicina: 0,
              brKupljenihKarata: 0
            }]
          };
          onChange([...tickets, newTicket]);
        }
      } else {
        // Aktiviraj BUNDLE kartu (samo za višednevne događaje)
        if (isSingleDayEvent) return; // Ne dozvoli bundle za jednodnevne
        
        const existingTicket = tickets.find(t => t.tip === tip);
        if (existingTicket) {
          // Dodaj BUNDLE kartu u postojeći tip
          const updatedTickets = tickets.map(ticket => {
            if (ticket.tip === tip) {
              return {
                ...ticket,
                bundleKarta: {
                  cena: tip === TICKET_TYPE_CONSTANTS.FREE ? 0 : 0,
                  kolicina: 0,
                  brKupljenihKarata: 0
                }
              };
            }
            return ticket;
          });
          onChange(updatedTickets);
        } else {
          // Kreiraj novi tip sa BUNDLE kartom
          const newTicket = {
            tip,
            bundleKarta: {
              cena: tip === TICKET_TYPE_CONSTANTS.FREE ? 0 : 0,
              kolicina: 0,
              brKupljenihKarata: 0
            },
            dnevneKarte: []
          };
          onChange([...tickets, newTicket]);
        }
      }
    } else {
      // Deaktiviraj kartu
      if (isSingleDayEvent || danDogadjaja === 'daily') {
        // Ukloni sve dnevne karte
        const updatedTickets = tickets.map(ticket => {
          if (ticket.tip === tip) {
            return {
              ...ticket,
              dnevneKarte: []
            };
          }
          return ticket;
        }).filter(ticket => ticket.dnevneKarte.length > 0 || ticket.bundleKarta);
        onChange(updatedTickets);
      } else if (danDogadjaja) {
        // Ukloni dnevnu kartu za specifičan dan
        const updatedTickets = tickets.map(ticket => {
          if (ticket.tip === tip) {
            return {
              ...ticket,
              dnevneKarte: ticket.dnevneKarte?.filter(dk => dk.dan !== danDogadjaja) || []
            };
          }
          return ticket;
        });
        onChange(updatedTickets);
      } else {
        // Ukloni BUNDLE kartu
        const updatedTickets = tickets.map(ticket => {
          if (ticket.tip === tip) {
            return {
              ...ticket,
              bundleKarta: null
            };
          }
          return ticket;
        }).filter(ticket => ticket.dnevneKarte.length > 0 || ticket.bundleKarta);
        onChange(updatedTickets);
      }
    }
  };

  // Funkcija za toggle custom karte
  const handleCustomToggle = (enabled, danDogadjaja = null) => {
    const customTip = getCustomTicketType();
    if (!customTip) return;
    
    handleToggle(customTip, enabled, danDogadjaja);
  };

  const handleChange = (tip, field, value, danDogadjaja = null) => {
    // Validacija da sprečava unos vrednosti manjih od 0
    let validatedValue = value;
    
    if (field === 'kolicina' || field === 'cena') {
      const numValue = parseFloat(value);
      if (isNaN(numValue) || numValue < 0) {
        // Ako je vrednost manja od 0 ili nije broj, postavi na 0
        validatedValue = 0;
      }
    }
    
    const updated = tickets.map(ticket => {
      if (ticket.tip === tip) {
        if (isSingleDayEvent || danDogadjaja === 'daily') {
          // Ažuriraj sve dnevne karte sa istom vrednošću
          return {
            ...ticket,
            dnevneKarte: ticket.dnevneKarte?.map(dk => ({ ...dk, [field]: validatedValue })) || []
          };
        } else if (danDogadjaja) {
          // Ažuriraj dnevnu kartu za specifičan dan
          return {
            ...ticket,
            dnevneKarte: ticket.dnevneKarte?.map(dk => 
              dk.dan === danDogadjaja ? { ...dk, [field]: validatedValue } : dk
            ) || []
          };
        } else {
          // Ažuriraj BUNDLE kartu
          return {
            ...ticket,
            bundleKarta: ticket.bundleKarta ? { ...ticket.bundleKarta, [field]: validatedValue } : null
          };
        }
      }
      return ticket;
    });
    onChange(updated);
  };

  // Funkcija za promenu custom karte
  const handleCustomChange = (field, value, danDogadjaja = null) => {
    const customTip = getCustomTicketType();
    if (!customTip) return;
    
    handleChange(customTip, field, value, danDogadjaja);
  };

  const renderBundleTicket = (tip, color, displayName) => {
    // Ne prikazuj bundle kartu za jednodnevne događaje
    if (isSingleDayEvent) return null;
    
    const ticket = tickets.find(t => t.tip === tip);
    const isActive = !!ticket?.bundleKarta;

    return (
      <Card 
        key={`${tip}_bundle`}
        className="ticket-card bundle-ticket"
        style={{ borderLeft: `4px solid ${color}` }}
        elevation={isActive ? 3 : 1}
      >
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              {displayName}
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  checked={isActive}
                  onChange={e => handleToggle(tip, e.target.checked)}
                  color="primary"
                />
              }
              label={isActive ? t('create_event.form.tickets.active') : t('create_event.form.tickets.inactive')}
              labelPlacement="start"
            />
          </Box>

          {isActive && (
            <div className="ticket-fields">
                                             {tip !== TICKET_TYPE_CONSTANTS.FREE && (
                  <TextField
                    label={t('create_event.form.tickets.price')}
                    type="number"
                    value={ticket.bundleKarta.cena}
                    onChange={(e) => handleChange(tip, 'cena', e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, 10)}
                    error={!!errors[`ulaznica_${tip}`]}
                    helperText={errors[`ulaznica_${tip}`]}
                    variant="outlined"
                    fullWidth
                    size="small"
                    inputProps={{ min: "0", step: "1", maxLength: 10 }}
                  />
                )}
                             <TextField
                 label={t('create_event.form.tickets.quantity')}
                 type="number"
                 value={ticket.bundleKarta.kolicina}
                 onChange={(e) => handleChange(tip, 'kolicina', e.target.value)}
                 onKeyDown={(e) => handleKeyDown(e, 5)}
                 error={!!errors[`ulaznica_${tip}`]}
                 helperText={errors[`ulaznica_${tip}`]}
                 variant="outlined"
                 fullWidth
                 size="small"
                 sx={{ mt: tip !== TICKET_TYPE_CONSTANTS.FREE ? 2 : 0 }}
                 inputProps={{ min: "0", step: "1", maxLength: 5 }}
               />
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderDailyTickets = (tip, color, displayName) => {
    if (days.length === 0) return null;

    const ticket = tickets.find(t => t.tip === tip);
    const isActive = ticket?.dnevneKarte && ticket.dnevneKarte.length > 0;
    const dnevnaKarta = ticket?.dnevneKarte?.[0]; // Uzimamo prvu kartu kao referencu

    return (
      <>
        <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
          {isSingleDayEvent ? t('create_event.form.tickets.single_day_ticket') : t('create_event.form.tickets.daily-tickets')}
        </Typography>
        
        <Card 
          key={`${tip}_daily`}
          className="ticket-card bundle-ticket"
          style={{ borderLeft: `4px solid ${color}` }}
          elevation={isActive ? 3 : 1}
        >
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                {displayName} - {isSingleDayEvent ? t('create_event.form.tickets.single_day_ticket') : t('create_event.form.tickets.daily-tickets')}
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={isActive}
                    onChange={e => handleToggle(tip, e.target.checked, 'daily')}
                    color="primary"
                  />
                }
                label={isActive ? t('create_event.form.tickets.active') : t('create_event.form.tickets.inactive')}
                labelPlacement="start"
              />
            </Box>

            {isActive && (
              <div className="ticket-fields">
                {!isSingleDayEvent && (
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary', fontStyle: 'italic' }}>
                    {t('create_event.form.tickets.apply-to-all')} {days.map(day => day.label).join(', ')}
                  </Typography>
                )}
                
                                 {tip !== TICKET_TYPE_CONSTANTS.FREE && (
                   <TextField
                     label={t('create_event.form.tickets.price')}
                     type="number"
                     value={dnevnaKarta?.cena || 0}
                     onChange={(e) => handleChange(tip, 'cena', e.target.value, 'daily')}
                     onKeyDown={(e) => handleKeyDown(e, 10)}
                     error={!!errors[`ulaznica_${tip}`]}
                     helperText={errors[`ulaznica_${tip}`]}
                     variant="outlined"
                     fullWidth
                     size="small"
                     inputProps={{ min: "0", step: "1", maxLength: 10 }}
                   />
                 )}
                                 <TextField
                   label={t('create_event.form.tickets.quantity')}
                   type="number"
                   value={dnevnaKarta?.kolicina || 0}
                   onChange={(e) => handleChange(tip, 'kolicina', e.target.value, 'daily')}
                   onKeyDown={(e) => handleKeyDown(e, 5)}
                   error={!!errors[`ulaznica_${tip}`]}
                   helperText={errors[`ulaznica_${tip}`]}
                   variant="outlined"
                   fullWidth
                   size="small"
                   sx={{ mt: tip !== TICKET_TYPE_CONSTANTS.FREE ? 2 : 0 }}
                   inputProps={{ min: "0", step: "1", maxLength: 5 }}
                 />
              </div>
            )}
          </CardContent>
        </Card>
      </>
    );
  };

  // Komponenta za custom ticket type
  const renderCustomTicketType = () => {
    const customTip = getCustomTicketType();
    const ticket = customTip ? tickets.find(t => t.tip === customTip) : null;
    const color = '#9c27b0'; // Purple boja za custom tip
    
    return (
      <Box>
        <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
          {t('create_event.form.tickets.custom_ticket_type')}
        </Typography>
        
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          {t('create_event.form.tickets.custom_info_message')}
        </Alert>
        
        <TextField
          multiline
          label={t('create_event.form.tickets.ticket_name')}
          value={customTicketName}
          onChange={(e) => setCustomTicketName(e.target.value)}
          variant="outlined"
          fullWidth
          size="small"
          placeholder={t('create_event.form.tickets.enter_ticket_name')}
          className="custom-ticket-name-input"
          sx={{ mb: 3 }}
          inputProps={{ maxLength: 30 }}
          error={customTicketName.trim().length > 0 && !isValidCustomName(customTicketName)}
        />
        
        {showCustomTicketFields && customTip && (
          <>
            {/* BUNDLE karta - prikazuje se samo za višednevne događaje */}
            {!isSingleDayEvent && (
              <>
                <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
                  {t('create_event.form.tickets.bundle-ticket')}
                </Typography>
                <Card 
                  className="ticket-card bundle-ticket"
                  style={{ borderLeft: `4px solid ${color}` }}
                  elevation={ticket?.bundleKarta ? 3 : 1}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">
                        {customTicketName}
                      </Typography>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={!!ticket?.bundleKarta}
                            onChange={e => handleCustomToggle(e.target.checked)}
                            color="primary"
                          />
                        }
                        label={ticket?.bundleKarta ? t('create_event.form.tickets.active') : t('create_event.form.tickets.inactive')}
                        labelPlacement="start"
                      />
                    </Box>

                    {ticket?.bundleKarta && (
                      <div className="ticket-fields">
                        <TextField
                          label={t('create_event.form.tickets.price')}
                          type="number"
                          value={ticket.bundleKarta.cena}
                          onChange={(e) => handleCustomChange('cena', e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, 10)}
                          error={!!errors[`ulaznica_${customTip}`]}
                          helperText={errors[`ulaznica_${customTip}`]}
                          variant="outlined"
                          fullWidth
                          size="small"
                          inputProps={{ min: "0", step: "1", maxLength: 10 }}
                        />
                        <TextField
                          label={t('create_event.form.tickets.quantity')}
                          type="number"
                          value={ticket.bundleKarta.kolicina}
                          onChange={(e) => handleCustomChange('kolicina', e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, 5)}
                          error={!!errors[`ulaznica_${customTip}`]}
                          helperText={errors[`ulaznica_${customTip}`]}
                          variant="outlined"
                          fullWidth
                          size="small"
                          sx={{ mt: 2 }}
                          inputProps={{ min: "0", step: "1", maxLength: 5 }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
            
            {/* Dnevne karte */}
            {days.length > 0 && (
              <>
                {!isSingleDayEvent && <Divider sx={{ my: 4 }} />}
                <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
                  {isSingleDayEvent ? t('create_event.form.tickets.single_day_ticket') : t('create_event.form.tickets.daily-tickets')}
                </Typography>
                
                <Card 
                  className="ticket-card bundle-ticket"
                  style={{ borderLeft: `4px solid ${color}` }}
                  elevation={ticket?.dnevneKarte?.length > 0 ? 3 : 1}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">
                        {customTicketName} - {isSingleDayEvent ? t('create_event.form.tickets.single_day_ticket') : t('create_event.form.tickets.daily-tickets')}
                      </Typography>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={ticket?.dnevneKarte && ticket.dnevneKarte.length > 0}
                            onChange={e => handleCustomToggle(e.target.checked, 'daily')}
                            color="primary"
                          />
                        }
                        label={(ticket?.dnevneKarte && ticket.dnevneKarte.length > 0) ? t('create_event.form.tickets.active') : t('create_event.form.tickets.inactive')}
                        labelPlacement="start"
                      />
                    </Box>

                    {ticket?.dnevneKarte && ticket.dnevneKarte.length > 0 && (
                      <div className="ticket-fields">
                        {!isSingleDayEvent && (
                          <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary', fontStyle: 'italic' }}>
                            {t('create_event.form.tickets.apply-to-all')} {days.map(day => day.label).join(', ')}
                          </Typography>
                        )}
                        
                        <TextField
                          label={t('create_event.form.tickets.price')}
                          type="number"
                          value={ticket.dnevneKarte[0]?.cena || 0}
                          onChange={(e) => handleCustomChange('cena', e.target.value, 'daily')}
                          onKeyDown={(e) => handleKeyDown(e, 10)}
                          error={!!errors[`ulaznica_${customTip}`]}
                          helperText={errors[`ulaznica_${customTip}`]}
                          variant="outlined"
                          fullWidth
                          size="small"
                          inputProps={{ min: "0", step: "1", maxLength: 10 }}
                        />
                        <TextField
                          label={t('create_event.form.tickets.quantity')}
                          type="number"
                          value={ticket.dnevneKarte[0]?.kolicina || 0}
                          onChange={(e) => handleCustomChange('kolicina', e.target.value, 'daily')}
                          onKeyDown={(e) => handleKeyDown(e, 5)}
                          error={!!errors[`ulaznica_${customTip}`]}
                          helperText={errors[`ulaznica_${customTip}`]}
                          variant="outlined"
                          fullWidth
                          size="small"
                          sx={{ mt: 2 }}
                          inputProps={{ min: "0", step: "1", maxLength: 5 }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </>
        )}
      </Box>
    );
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <div className="event-tickets-root">
      <Typography variant="h5" sx={{ mb: 3, textAlign: 'center', fontWeight: 600 }}>
        {t('create_event.form.tickets.types_of_tickets')}
      </Typography>

      <Paper elevation={2} sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{ 
            bgcolor: 'grey.100',
            '& .MuiTab-root': {
              minHeight: 64,
              fontSize: '1rem',
              fontWeight: 600
            },
            '& .MuiTabs-indicator': {
              backgroundColor: activeTab === TICKET_TYPES.length ? '#9c27b0' : (TICKET_TYPES[activeTab]?.color || '#1976d2'),
              height: 4
            }
          }}
        >
          {TICKET_TYPES.map(({ tip, displayName, color }, index) => (
            <Tab 
              key={tip}
              label={displayName}
              sx={{ 
                color: activeTab === index ? color : 'text.secondary',
                '&.MuiTab-root': {
                  minHeight: 64,
                  fontSize: '1rem',
                  fontWeight: 600
                },
                '& .MuiTabs-indicator': {
                  backgroundColor: TICKET_TYPES[activeTab]?.color || '#1976d2',
                  height: 4
                }
              }}
            />
          ))}
          <Tab 
            key="custom"
            label={t('create_event.form.tickets.custom_type')}
            sx={{ 
              color: activeTab === TICKET_TYPES.length ? '#9c27b0' : 'text.secondary',
              '&.MuiTab-root': {
                minHeight: 64,
                fontSize: '1rem',
                fontWeight: 600
              }
            }}
          />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {TICKET_TYPES.map(({ tip, color, displayName }, index) => (
            <div key={tip} style={{ display: activeTab === index ? 'block' : 'none' }}>
              {/* BUNDLE karta - prikazuje se samo za višednevne događaje */}
              {!isSingleDayEvent && (
                <>
                  <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
                    {t('create_event.form.tickets.bundle-ticket')}
                  </Typography>
                  {renderBundleTicket(tip, color, displayName)}
                </>
              )}
              
              {/* Dnevne karte - za jednodnevne događaje ovo je glavna opcija */}
              {days.length > 0 && (
                <>
                  {!isSingleDayEvent && <Divider sx={{ my: 4 }} />}
                  {renderDailyTickets(tip, color, displayName)}
                </>
              )}
            </div>
          ))}
          
          {/* Custom ticket type tab */}
          <div style={{ display: activeTab === TICKET_TYPES.length ? 'block' : 'none' }}>
            {renderCustomTicketType()}
          </div>
        </Box>
      </Paper>

      {/* Dugme za prikaz grešaka */}
      {hasErrors() && (
        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Tooltip>
            <IconButton
              onClick={showErrors}
              color="error"
              size="large"
              sx={{
                backgroundColor: 'error.light',
                color: 'white',
                '&:hover': {
                  backgroundColor: 'error.main',
                }
              }}
            >
              <ErrorOutline />
            </IconButton>
          </Tooltip>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            {t('create_event.form.tickets.snackbar.main-msg')}
          </Typography>
        </Box>
      )}

             {/* Snackbar sa greškama */}
       <Snackbar
         open={showErrorSnackbar}
         autoHideDuration={10000}
         onClose={handleCloseSnackbar}
         anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
       >
         <Alert 
           onClose={handleCloseSnackbar} 
           severity="error" 
           variant="filled"
           sx={{ width: '100%', maxWidth: '600px' }}
         >
           <Box sx={{ mb: 2 }}>
             <Typography variant="h6" sx={{ mb: 1 }}>
               {t('create_event.form.tickets.snackbar.header')}
             </Typography>
             {Object.entries(errors).map(([key, error]) => (
               <Typography key={key} variant="body2" sx={{ mb: 0.5 }}>
                 • {error}
               </Typography>
             ))}
           </Box>
         </Alert>
       </Snackbar>

       {/* Tooltip za limit karaktera */}
       <Snackbar
         open={showLimitTooltip}
         autoHideDuration={2000}
         onClose={() => setShowLimitTooltip(false)}
         anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
       >
         <Alert 
           onClose={() => setShowLimitTooltip(false)} 
           severity="warning" 
           variant="filled"
           sx={{ width: 'auto', minWidth: '300px' }}
         >
           {t('create_event.max-length-text')}
         </Alert>
       </Snackbar>

       {errors.tipoviUlaznica && (
         <Alert severity="error" sx={{ mt: 3 }}>
           {errors.tipoviUlaznica}
         </Alert>
       )}
     </div>
   );
 }
