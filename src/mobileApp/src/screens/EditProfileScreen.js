import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import LottieView from 'lottie-react-native';
import { useTranslation } from 'react-i18next';
import config from '../config';

const EditProfileScreen = ({ navigation }) => {
    const { userData, updateUserData, loading, error, isGuest } = useUser();
    const { theme } = useTheme();
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        ime: '',
        prezime: '',
        telefon: '',
        grad: '',
        pol: '',
        datumRodjenja: '',
        slika: null,
    });
    const [editingField, setEditingField] = useState(null);
    const [saving, setSaving] = useState(false);
    const [profileImageUri, setProfileImageUri] = useState(null);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [showGenderPicker, setShowGenderPicker] = useState(false);

    // Funkcija za konvertovanje Base64 u file URI
    const convertBase64ToFileUri = async (base64Data) => {
        try {
            if (!base64Data) return null;
            
            const fileName = `profile_image_${Date.now()}.jpg`;
            const fileUri = `${FileSystem.documentDirectory}${fileName}`;
            
            await FileSystem.writeAsStringAsync(fileUri, base64Data, {
                encoding: FileSystem.EncodingType.Base64,
            });
            
            return fileUri;
        } catch (error) {
            console.error('Error converting profile image base64 to file:', error);
            return null;
        }
    };

    // Funkcija za formatiranje datuma za prikaz
    const formatDateForDisplay = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        // Koristi srpski format dd.mm.yyyy
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}.${month}.${year}`;
    };

    // Funkcija za formatiranje datuma za backend
    const formatDateForBackend = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        // Koristi UTC da izbegneš probleme sa time zonama
        const year = date.getUTCFullYear();
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const day = String(date.getUTCDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Funkcija za validaciju i formatiranje datuma (dd.mm.yyyy)
    const formatDateInput = (text) => {
        // Ukloni sve karaktere osim brojeva
        const numbers = text.replace(/[^\d]/g, '');
        
        // Formatiraj u dd.mm.yyyy
        if (numbers.length <= 2) {
            return numbers;
        } else if (numbers.length <= 4) {
            return numbers.slice(0, 2) + '.' + numbers.slice(2);
        } else if (numbers.length <= 8) {
            return numbers.slice(0, 2) + '.' + numbers.slice(2, 4) + '.' + numbers.slice(4, 8);
        } else {
            return numbers.slice(0, 2) + '.' + numbers.slice(2, 4) + '.' + numbers.slice(4, 8);
        }
    };

    // Funkcija za konverziju dd.mm.yyyy ili dd/mm/yyyy u Date objekat
    const parseDateInput = (dateString) => {
        if (!dateString || dateString.length !== 10) return null;
        
        // Zameni tačke sa kosim crtama ako postoje
        const normalizedDate = dateString.replace(/\./g, '/');
        const parts = normalizedDate.split('/');
        
        if (parts.length !== 3) return null;
        
        const day = parseInt(parts[0]);
        const month = parseInt(parts[1]) - 1; // Mesec počinje od 0
        const year = parseInt(parts[2]);
        
        if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
        
        // Proveri da li su vrednosti u validnim opsezima
        if (day < 1 || day > 31 || month < 0 || month > 11 || year < 1900 || year > new Date().getFullYear()) {
            return null;
        }
        
        // Koristi UTC da izbegneš probleme sa time zonama
        const date = new Date(Date.UTC(year, month, day));
        
        // Proveri da li je datum validan
        if (date.getUTCDate() !== day || date.getUTCMonth() !== month || date.getUTCFullYear() !== year) {
            return null;
        }
        
        return date;
    };

        // Funkcija za proveru da li je slika default avatar
    const isDefaultAvatar = (imageUrl) => {
        if (!imageUrl) return true;
        return imageUrl.includes('male-face-avatar-icon-set-flat-design-social-media-profiles') ||
               imageUrl.includes('360_F_1166067709_2SooAuPWXp20XkGev7oOT7nuK1VThCsN_dze0ej') ||
               imageUrl.includes('profil-image.jpg');
    };

    // Funkcije za datepicker
    const showDatePickerModal = () => {
        if (formData.datumRodjenja) {
            const parsedDate = parseDateInput(formData.datumRodjenja);
            if (parsedDate) {
                setSelectedDate(parsedDate);
            }
        }
        setShowDatePicker(true);
    };

    const hideDatePickerModal = () => {
        setShowDatePicker(false);
    };

    const handleDateChange = (event, date) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }
        
        if (date) {
            setSelectedDate(date);
            if (Platform.OS === 'ios') {
                // Za iOS ćemo ažurirati formData tek kada se potvrdi
            } else {
                // Za Android odmah ažuriramo
                const formattedDate = formatDateForDisplay(date.toISOString());
                setFormData(prev => ({ ...prev, datumRodjenja: formattedDate }));
            }
        }
    };

    const confirmDateSelection = () => {
        const formattedDate = formatDateForDisplay(selectedDate.toISOString());
        setFormData(prev => ({ ...prev, datumRodjenja: formattedDate }));
        setShowDatePicker(false);
    };

    const cancelDateSelection = () => {
        setShowDatePicker(false);
    };

    // Funkcije za padajući meni za pol
    const showGenderPickerModal = () => {
        setShowGenderPicker(true);
    };

    const hideGenderPickerModal = () => {
        setShowGenderPicker(false);
    };

    const selectGender = (gender) => {
        // Mapiraj lokalizovane ključeve na backend vrednosti
        let backendValue;
        switch (gender) {
            case 'male':
                backendValue = 'Muško';
                break;
            case 'female':
                backendValue = 'Žensko';
                break;
            case 'other':
                backendValue = 'Drugo';
                break;
            default:
                backendValue = gender;
        }
        setFormData(prev => ({ ...prev, pol: backendValue }));
        setShowGenderPicker(false);
    };

    // Funkcija za mapiranje srpskih vrednosti pola na lokalizovane vrednosti
    const getLocalizedGender = (gender) => {
        switch (gender) {
            case 'Muško':
                return t('mobileEditProfile.genderOptions.male');
            case 'Žensko':
                return t('mobileEditProfile.genderOptions.female');
            case 'Drugo':
                return t('mobileEditProfile.genderOptions.other');
            default:
                return gender || t('mobileEditProfile.requiredField');
        }
    };

    // Funkcija za proveru da li korisnik ima svoju ličnu sliku
    const hasCustomImage = () => {
        return formData.slika && !isDefaultAvatar(formData.slika);
    };

    useEffect(() => {
        if (userData) {
            setFormData({
                ime: userData.ime || '',
                prezime: userData.prezime || '',
                telefon: userData.telefon || '',
                grad: userData.grad || '',
                pol: userData.pol || '',
                datumRodjenja: userData.datumRodjenja ? formatDateForDisplay(userData.datumRodjenja) : '',
                slika: userData.slika || null,
            });
            
            // Inicijalizuj selectedDate sa datumom rodjenja ako postoji
            if (userData.datumRodjenja) {
                const parsedDate = new Date(userData.datumRodjenja);
                if (!isNaN(parsedDate.getTime())) {
                    setSelectedDate(parsedDate);
                }
            }
        }
    }, [userData]);

    // Konvertuj profile sliku kada se učita
    useEffect(() => {
        const processProfileImage = async () => {
            if (formData.slika && !formData.slika.startsWith('http')) {
                const fileUri = await convertBase64ToFileUri(formData.slika);
                if (fileUri) {
                    setProfileImageUri(fileUri);
                }
            } else if (formData.slika && formData.slika.startsWith('http')) {
                setProfileImageUri(formData.slika);
            } else {
                setProfileImageUri(null);
            }
        };

        processProfileImage();
    }, [formData.slika]);

    const handleChange = (name, value) => {
            setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEdit = (fieldName) => {
        setEditingField(fieldName);
    };

    const handleSave = async (fieldName) => {
        setSaving(true);
        try {
            const updateData = {};
            
            // Proveri da li je polje prazno (osim za sliku, datum i pol)
            if (fieldName !== 'slika' && fieldName !== 'datumRodjenja' && fieldName !== 'pol' && (!formData[fieldName] || formData[fieldName].trim() === '')) {
                Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.requiredField'));
                setSaving(false);
                return;
            }
            
            // Posebna validacija za pol
            if (fieldName === 'pol' && (!formData[fieldName] || formData[fieldName] === '')) {
                Alert.alert(t('mobileEditProfile.error'), 'Pol mora biti izabran');
                setSaving(false);
                return;
            }
            
            // Posebna validacija za datum
            if (fieldName === 'datumRodjenja' && (!formData[fieldName] || formData[fieldName] === '')) {
                Alert.alert(t('mobileEditProfile.error'), 'Datum rođenja mora biti unet');
                setSaving(false);
                return;
            }
            
            // Za polja koja nisu datum, pol ili slika, trimuj vrednost
            if (fieldName !== 'datumRodjenja' && fieldName !== 'pol' && fieldName !== 'slika') {
                updateData[fieldName] = formData[fieldName].trim();
            } else {
            updateData[fieldName] = formData[fieldName];
            }

            // Ako je datum, validiraj i konvertuj
            if (fieldName === 'datumRodjenja') {
                const parsedDate = parseDateInput(formData[fieldName]);
                if (!parsedDate) {
                    Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.invalidDate'));
                    setSaving(false);
                    return;
                }
                // Formatiraj datum u YYYY-MM-DD format koristeći UTC
                const year = parsedDate.getUTCFullYear();
                const month = String(parsedDate.getUTCMonth() + 1).padStart(2, '0');
                const day = String(parsedDate.getUTCDate()).padStart(2, '0');
                updateData[fieldName] = `${year}-${month}-${day}`;
            } else if (fieldName === 'pol') {
                // Za pol, ne trimuj jer su to fiksne vrednosti
                updateData[fieldName] = formData[fieldName];
            } else if (fieldName === 'slika') {
                // Za sliku, ne trimuj jer je to base64 string
                updateData[fieldName] = formData[fieldName];
            } else {
                // Za ostala polja, trimuj vrednost
                updateData[fieldName] = formData[fieldName].trim();
            }

            // Ako je telefon, validiraj format
            if (fieldName === 'telefon') {
                const phoneNumber = formData[fieldName];
                if (!phoneNumber) {
                    Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.requiredField'));
                    setSaving(false);
                    return;
                }

                // Ukloni sve razmake i specijalne karaktere osim + i brojeva
                const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');
                
                // Proveri srpski format: (0|+381)6... ili međunarodni format: +[kod države][broj]
                const serbianRegex = /^(\+381|0)6[0-9]{7,8}$/;
                const internationalRegex = /^\+?[1-9]\d{7,14}$/;
                
                if (!serbianRegex.test(cleanPhone) && !internationalRegex.test(cleanPhone)) {
                    Alert.alert(
                        t('mobileEditProfile.error'), 
                        `${t('mobileEditProfile.enter-valid-phone')}:\n\n+381601234567 (${t('mobileEditProfile.international')})\n0601234567 (${t('mobileEditProfile.serbian')})`
                    );
                    setSaving(false);
                    return;
                }

                // Ako je u srpskom formatu koji počinje sa 0, konvertuj u međunarodni +381 format
                updateData[fieldName] = cleanPhone.startsWith('0') ? 
                    '+381' + cleanPhone.substring(1) : 
                    cleanPhone;
            }


            const success = await updateUserData(updateData);
            
            if (success) {
                setEditingField(null);
            } else {
            }
        } catch (error) {
            console.error('Error saving field:', error);
            Alert.alert(t('mobileEditProfile.error'), 'Greška pri čuvanju podataka');
        } finally {
            setSaving(false);
        }
    };

    const handleChangePhoto = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.requiredField'));
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
                base64: false, // NE treba base64!
            });

            if (!result.canceled && result.assets[0]) {
                const localUri = result.assets[0].uri;
                await saveProfileImage(localUri);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.imageUploadError'));
        }
    };

    const saveProfileImage = async (imageUri) => {
        try {
            
            // Koristi expo-file-system za konverziju u base64
            const base64String = await FileSystem.readAsStringAsync(imageUri, {
                encoding: FileSystem.EncodingType.Base64,
            });
            

            // Šaljemo base64 backendu kao polje 'slika'
            const success = await updateUserData({ slika: base64String });
            if (success) {
                setFormData(prev => ({ ...prev, slika: base64String }));
            }
        } catch (error) {
            console.error('Error saving profile image:', error);
            Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.imageUploadError'));
        }
    };

    const handleRemovePhoto = () => {
        Alert.alert(
            t('mobileEditProfile.removeProfileImage'),
            t('mobileEditProfile.removeImageConfirm'),
            [
                {
                    text: t('mobileEditProfile.cancel'),
                    style: 'cancel'
                },
                {
                    text: t('mobileEditProfile.removeProfileImage'),
                    style: 'destructive',
                    onPress: async () => {
                                                try {
                            // Ukloni profilnu sliku
                            const success = await updateUserData({ slika: null });
                            if (success) {
                                setFormData(prev => ({ ...prev, slika: null }));
                            }
                        } catch (error) {
                            console.error('Error removing profile image:', error);
                            Alert.alert(t('mobileEditProfile.error'), t('mobileEditProfile.imageUploadError'));
                        }
                    }
                }
            ]
        );
    };

    const renderField = (fieldName, label, keyboardType = 'default') => {
        const isDateField = fieldName === 'datumRodjenja';
        const isGenderField = fieldName === 'pol';
        
        return (
            <View style={styles.formGroup}>
                <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
                {editingField === fieldName ? (
                    <View style={styles.editContainer}>
                        {isDateField ? (
                            <TouchableOpacity
                                style={[styles.dateInput, { 
                                    backgroundColor: theme.colors.surface, 
                                    borderColor: theme.colors.border,
                                }]}
                                onPress={showDatePickerModal}
                            >
                                <Text style={[styles.dateInputText, { 
                                    color: formData[fieldName] ? theme.colors.text : theme.colors.textTertiary 
                                }]}>
                                    {formData[fieldName] || 'dd.mm.yyyy'}
                                </Text>
                                <Ionicons name="calendar" size={20} color={theme.colors.text} />
                            </TouchableOpacity>
                        ) : isGenderField ? (
                            <TouchableOpacity
                                style={[styles.genderInput, { 
                                    backgroundColor: theme.colors.surface, 
                                    borderColor: theme.colors.border,
                                }]}
                                onPress={showGenderPickerModal}
                            >
                                <Text style={[styles.genderInputText, { color: theme.colors.text }]}>
                                    {formData[fieldName] ? getLocalizedGender(formData[fieldName]) : t('mobileEditProfile.selectGender')}
                                </Text>
                                <Ionicons name="chevron-down" size={20} color={theme.colors.text} />
                            </TouchableOpacity>
                        ) : (
                        <TextInput
                            style={[styles.input, { 
                                backgroundColor: theme.colors.surface, 
                                borderColor: theme.colors.border,
                                color: theme.colors.text 
                            }]}
                            value={formData[fieldName]}
                            onChangeText={(text) => handleChange(fieldName, text)}
                                keyboardType={keyboardType}
                            autoFocus={true}
                                placeholder=""
                            placeholderTextColor={theme.colors.textTertiary}
                        />
                        )}
                        <TouchableOpacity
                            style={[styles.saveFieldButton, { backgroundColor: theme.colors.primary }, saving && { backgroundColor: theme.colors.textTertiary }]}
                            onPress={() => handleSave(fieldName)}
                            disabled={saving}
                        >
                            <Text style={[styles.saveFieldButtonText, { color: theme.colors.onPrimary }]}>
                                {saving ? t('mobileEditProfile.loading') : t('mobileEditProfile.save')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={[styles.fieldContainer, { 
                        backgroundColor: theme.colors.overlay, 
                        borderColor: theme.colors.border 
                    }]}>
                        <Text style={[styles.fieldText, { color: theme.colors.text }]}>
                            {isGenderField ? getLocalizedGender(formData[fieldName]) : (formData[fieldName] || t('mobileEditProfile.requiredField'))}
                        </Text>
                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => handleEdit(fieldName)}
                        >
                            <Text style={[styles.editButtonText, { color: theme.colors.text }]}>{t('mobileEditProfile.edit')}</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    if (loading) {
        return (
            <LinearGradient colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]} style={styles.container}>
                <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
                    <View style={styles.loadingContainer}>
                        <Text style={[styles.loadingText, { color: theme.colors.text }]}>{t('mobileEditProfile.loading')}</Text>
                    </View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    if (isGuest) {
        return (
            <LinearGradient colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]} style={styles.container}>
                <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
                    <View style={{flex:1, justifyContent:'center', alignItems:'center', padding:24}}>
                        <LottieView source={require('../../assets/lock.json')} autoPlay loop style={{width:180, height:180}} />
                        <Text style={{fontSize:20, fontWeight:'bold', color: theme.colors.text, marginTop:20, textAlign:'center'}}>Morate biti prijavljeni da biste menjali profil</Text>
                        <Text style={{fontSize:16, color: theme.colors.textSecondary, marginTop:10, textAlign:'center'}}>Prijavite se ili napravite nalog da biste koristili ovu funkciju.</Text>
                        <TouchableOpacity style={[styles.changePass, { backgroundColor: theme.colors.primary }]} onPress={()=>navigation.navigate('Login')}><Text style={[styles.changePassText, { color: theme.colors.onPrimary }]}>Prijava</Text></TouchableOpacity>
                        <TouchableOpacity style={[styles.cancelButton, { backgroundColor: theme.colors.secondary }]} onPress={()=>navigation.navigate('Register')}><Text style={[styles.cancelButtonText, { color: theme.colors.onSecondary }]}>Registracija</Text></TouchableOpacity>
                    </View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient
            colors={[theme.colors.gradientStart, theme.colors.gradientMiddle, theme.colors.gradientEnd]}
            style={styles.container}
        >
            <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
                <KeyboardAvoidingView 
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    <ScrollView 
                        contentContainerStyle={styles.scrollContainer}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                         {/* Dugme za back */}
                        <TouchableOpacity 
                            style={styles.backButton} 
                            onPress={() => navigation.goBack()}
                        >
                            <Ionicons name="arrow-back" size={28} color={theme.colors.text} />
                        </TouchableOpacity>
                        
                        {error ? (
                            <View style={[styles.errorContainer, { backgroundColor: theme.colors.error + '20', borderColor: theme.colors.error }]}>
                                <Text style={[styles.errorText, { color: theme.colors.error }]}>{error}</Text>
                            </View>
                        ) : null}

                        <View style={styles.profileImageContainer}>
                            <View style={styles.imageContainer}>
                                {profileImageUri ? (
                                    <Image
                                        source={{ uri: profileImageUri }}
                                        style={[styles.profileImage, { borderColor: theme.colors.onPrimary, shadowColor: theme.colors.shadow }]}
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <Image
                                        source={require('../../assets/profil-image.jpg')}
                                        style={[styles.profileImage, { borderColor: theme.colors.onPrimary, shadowColor: theme.colors.shadow }]}
                                        resizeMode="cover"
                                    />
                                )}
                            </View>

                            <View style={styles.imageControls}>
                                <TouchableOpacity 
                                    style={[styles.changePhotoButton, { backgroundColor: theme.colors.overlay }]}
                                    onPress={handleChangePhoto}
                                >
                                    <Text style={[styles.changePhotoText, { color: theme.colors.text }]}>{t('mobileEditProfile.changeProfileImage')}</Text>
                                </TouchableOpacity>
                                
                                {hasCustomImage() && (
                                    <TouchableOpacity 
                                        style={[styles.removeButton, { 
                                            backgroundColor: theme.colors.error, 
                                            shadowColor: theme.colors.shadow,
                                            borderColor: theme.colors.onPrimary 
                                        }]}
                                        onPress={handleRemovePhoto}
                                    >
                                        <Ionicons name="trash" size={18} color={theme.colors.onPrimary} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        {renderField('ime', t('mobileEditProfile.firstName'))}
                        {renderField('prezime', t('mobileEditProfile.lastName'))}
                        {renderField('telefon', t('mobileEditProfile.phone'), 'phone-pad')}
                        {renderField('grad', t('mobileEditProfile.city'))}
                        {renderField('pol', t('mobileEditProfile.gender'))}
                        {renderField('datumRodjenja', t('mobileEditProfile.birthDate'))}

                        <TouchableOpacity
                            style={[styles.changePass, { backgroundColor: theme.colors.primary }]}
                            onPress={() => navigation.navigate("EditPassword")}
                        >
                            <Text style={[styles.changePassText, { color: theme.colors.onPrimary }]}>{t('mobileEditProfile.changePassword')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.cancelButton, { backgroundColor: theme.colors.secondary }]}
                            onPress={() => navigation.goBack()}
                        >
                            <Text style={[styles.cancelButtonText, { color: theme.colors.onSecondary }]}>{t('mobileEditProfile.cancel')}</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </KeyboardAvoidingView>

                {/* DatePicker Modal */}
                {showDatePicker && (
                    <Modal
                        visible={showDatePicker}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={hideDatePickerModal}
                    >
                        <View style={styles.modalOverlay}>
                            <View style={[styles.modalContent, { 
                                backgroundColor: theme.colors.surface,
                                borderWidth: 1,
                                borderColor: theme.colors.border
                            }]}>
                                <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
                                    <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                                        {t('mobileEditProfile.selectBirthDate')}
                                    </Text>
                                </View>
                                
                                <View style={[styles.datePicker, { backgroundColor: theme.colors.surface }]}>
                                    <DateTimePicker
                                        value={selectedDate}
                                        mode="date"
                                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                        onChange={handleDateChange}
                                        maximumDate={new Date()}
                                        minimumDate={new Date(1900, 0, 1)}
                                        style={[styles.datePicker, { 
                                            backgroundColor: theme.colors.surface,
                                            color: theme.colors.text 
                                        }]}
                                        textColor={theme.colors.text}
                                        accentColor={theme.colors.primary}
                                        themeVariant={theme.colors.background === '#ffffff' ? 'light' : 'dark'}
                                    />
                                </View>
                                
                                {Platform.OS === 'ios' && (
                                    <View style={[styles.modalActions, { borderTopColor: theme.colors.border }]}>
                                        <TouchableOpacity
                                            style={[styles.modalButton, { backgroundColor: theme.colors.secondary }]}
                                            onPress={cancelDateSelection}
                                        >
                                            <Text style={[styles.modalButtonText, { color: theme.colors.onSecondary }]}>
                                                {t('mobileEditProfile.cancel')}
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                                            onPress={confirmDateSelection}
                                        >
                                            <Text style={[styles.modalButtonText, { color: theme.colors.onPrimary }]}>
                                                {t('mobileEditProfile.confirm')}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </View>
                    </Modal>
                )}

                {/* Gender Picker Modal */}
                {showGenderPicker && (
                    <Modal
                        visible={showGenderPicker}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={hideGenderPickerModal}
                    >
                        <View style={styles.modalOverlay}>
                            <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
                                <View style={styles.modalHeader}>
                                    <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                                        {t('mobileEditProfile.selectGender')}
                                    </Text>
                                </View>
                                
                                <View style={styles.genderOptions}>
                                    <TouchableOpacity
                                        style={[styles.genderOption, { 
                                            backgroundColor: formData.pol === 'Muško' ? theme.colors.primary : theme.colors.overlay,
                                            borderColor: theme.colors.border 
                                        }]}
                                        onPress={() => selectGender('male')}
                                    >
                                        <Text style={[styles.genderOptionText, { 
                                            color: formData.pol === 'Muško' ? theme.colors.onPrimary : theme.colors.text 
                                        }]}>
                                            {t('mobileEditProfile.genderOptions.male')}
                                        </Text>
                                    </TouchableOpacity>
                                    
                                    <TouchableOpacity
                                        style={[styles.genderOption, { 
                                            backgroundColor: formData.pol === 'Žensko' ? theme.colors.primary : theme.colors.overlay,
                                            borderColor: theme.colors.border 
                                        }]}
                                        onPress={() => selectGender('female')}
                                    >
                                        <Text style={[styles.genderOptionText, { 
                                            color: formData.pol === 'Žensko' ? theme.colors.onPrimary : theme.colors.text 
                                        }]}>
                                            {t('mobileEditProfile.genderOptions.female')}
                                        </Text>
                                    </TouchableOpacity>
                                    
                                    <TouchableOpacity
                                        style={[styles.genderOption, { 
                                            backgroundColor: formData.pol === 'Drugo' ? theme.colors.primary : theme.colors.overlay,
                                            borderColor: theme.colors.border 
                                        }]}
                                        onPress={() => selectGender('other')}
                                    >
                                        <Text style={[styles.genderOptionText, { 
                                            color: formData.pol === 'Drugo' ? theme.colors.onPrimary : theme.colors.text 
                                        }]}>
                                            {t('mobileEditProfile.genderOptions.other')}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                                
                                <TouchableOpacity
                                    style={[styles.modalButton, { backgroundColor: theme.colors.secondary }]}
                                    onPress={hideGenderPickerModal}
                                >
                                    <Text style={[styles.modalButtonText, { color: theme.colors.onSecondary }]}>
                                        {t('mobileEditProfile.cancel')}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </Modal>
                )}
            </SafeAreaView>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    scrollContainer: {
        flexGrow: 1,
        padding: 20,
        paddingTop: 60,
        paddingBottom: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 18,
    },
    errorContainer: {
        padding: 15,
        borderRadius: 8,
        marginBottom: 20,
        borderWidth: 1,
    },
    errorText: {
        fontSize: 14,
        textAlign: 'center',
    },
    profileImageContainer: {
        alignItems: 'center',
        marginBottom: 30,
    },
    imageContainer: {
        marginBottom: 10,
    },
    imageControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    profileImage: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 3,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    removeButton: {
        position: 'absolute',
        top: -8,
        right: -8,
        borderRadius: 15,
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
        borderWidth: 2,
        zIndex: 10,
    },
    changePhotoButton: {
        marginTop: 10,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    changePhotoText: {
        fontSize: 16,
        fontWeight: '500',
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        marginBottom: 8,
        fontWeight: '500',
    },
    fieldContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
    },
    fieldText: {
        fontSize: 16,
        flex: 1,
    },
    editContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    input: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        flex: 1,
        marginRight: 10,
    },
    editButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 4,
    },
    editButtonText: {
        fontSize: 14,
        fontWeight: '500',
    },
    saveFieldButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 4,
    },
    saveFieldButtonText: {
        fontSize: 14,
        fontWeight: '500',
    },
    changePass: {
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 20,
    },
    changePassText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    cancelButton: {
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10,
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    backButton: {
    position: 'absolute',
    top: 60,
    left: 10,
    zIndex: 10,
    backgroundColor: 'transparent',
    padding: 6,
},
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flex: 1,
        marginRight: 10,
    },
    dateInputText: {
        fontSize: 16,
        fontWeight: '500',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '80%',
        borderRadius: 10,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    modalHeader: {
        padding: 15,
        borderBottomWidth: 1,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    datePicker: {
        width: '100%',
        padding: 15,
        backgroundColor: 'transparent',
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        padding: 15,
        borderTopWidth: 1,
    },
    modalButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    modalButtonText: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    genderOptions: {
        padding: 15,
    },
    genderOption: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        marginBottom: 8,
        borderWidth: 1,
        alignItems: 'center',
    },
    genderOptionText: {
        fontSize: 16,
        fontWeight: '500',
    },
    genderInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flex: 1,
        marginRight: 10,
    },
    genderInputText: {
        fontSize: 16,
        fontWeight: '500',
},

});

export default EditProfileScreen;