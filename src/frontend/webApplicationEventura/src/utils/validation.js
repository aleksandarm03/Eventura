// Utility funkcije za validaciju šifre i telefona

// Regex patterni za validaciju
export const PASSWORD_REGEX = {
    // Osnovna validacija: minimum 8 karaktera, jedno veliko slovo, jedno malo slovo i jedan broj
    BASIC: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
    // Srednja validacija: dodaje specijalne karaktere
    MEDIUM: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/,
    // Jaka validacija: dodatni zahtevi
    STRONG: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])(?!.*(.)\1{2,}).{10,}$/
};

export const PHONE_REGEX = {
    // Međunarodni format: +381601234567
    INTERNATIONAL: /^\+?[1-9]\d{7,14}$/,
    // Srpski format: 0601234567 ili +381601234567
    SERBIAN: /^(\+381|0)6[0-9]{7,8}$/,
    // Opšti format: +[kod države][broj]
    GENERAL: /^\+?[1-9]\d{7,14}$/
};

/**
 * Validira šifru i vraća detaljne informacije
 * @param {string} password - Šifra za validaciju
 * @param {function} t - i18n translation funkcija
 * @returns {object} - Objekat sa validacijskim rezultatima
 */
export const validatePassword = (password, t) => {
    if (!password) {
        return {
            isValid: false,
            score: 0,
            strength: 'none',
            requirements: {
                minLength: false,
                uppercase: false,
                lowercase: false,
                number: false,
                special: false,
                noSpaces: false,
                noConsecutive: false,
                noCommonPatterns: false
            },
            message: t ? t('login.passwordValidation.enterPassword') : 'Unesite šifru'
        };
    }

    const requirements = {
        minLength: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /\d/.test(password),
        special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
        noSpaces: !/\s/.test(password),
        noConsecutive: !/(.)\1{2,}/.test(password),
        noCommonPatterns: !/(123|abc|qwe|asd|password|123456)/i.test(password)
    };

    // Izračunaj score (0-10)
    let score = 0;
    Object.values(requirements).forEach(met => met && score++);
    if (password.length >= 12) score++;
    if (password.length >= 16) score++;

    // Odredi snagu šifre
    let strength = 'weak';
    if (score >= 8) strength = 'excellent';
    else if (score >= 6) strength = 'good';
    else if (score >= 4) strength = 'medium';
    else if (score >= 2) strength = 'weak';

    // Osnovna validacija
    const isValid = PASSWORD_REGEX.BASIC.test(password);

    return {
        isValid,
        score,
        strength,
        requirements,
        message: getPasswordMessage(requirements, strength, t)
    };
};

/**
 * Validira broj telefona
 * @param {string} phone - Broj telefona za validaciju
 * @param {function} t - i18n translation funkcija
 * @returns {object} - Objekat sa validacijskim rezultatima
 */
export const validatePhone = (phone, t) => {
    if (!phone) {
        return {
            isValid: false,
            format: 'none',
            message: t('login.phoneValidation.enterPhone')
        };
    }

    // Ukloni sve razmake i specijalne karaktere osim + i brojeva
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    // Proveri različite formate
    if (PHONE_REGEX.INTERNATIONAL.test(cleanPhone)) {
        return {
            isValid: true,
            format: 'international',
            message: t('login.phoneValidation.validInternational')
        };
    }
    
    if (PHONE_REGEX.SERBIAN.test(cleanPhone)) {
        return {
            isValid: true,
            format: 'serbian',
            message: t('login.phoneValidation.validSerbian')
        };
    }

    // Ako počinje sa 0, dodaj +381
    if (cleanPhone.startsWith('0') && cleanPhone.length === 10) {
        const internationalFormat = '+381' + cleanPhone.substring(1);
        if (PHONE_REGEX.INTERNATIONAL.test(internationalFormat)) {
            return {
                isValid: true,
                format: 'serbian_convertible',
                message: t('login.phoneValidation.convertibleToInternational'),
                suggestedFormat: internationalFormat
            };
        }
    }

    return {
        isValid: false,
        format: 'invalid',
        message: t('login.phoneValidation.invalidFormat')
    };
};

/**
 * Validira JMBG (Jedinstveni Matični Broj Građanina)
 * @param {string} jmbg - JMBG za validaciju
 * @param {function} t - i18n translation funkcija
 * @returns {object} - Objekat sa validacijskim rezultatima
 */
export const validateJMBG = (jmbg, t) => {
    if (!jmbg) {
        return {
            isValid: false,
            message: t('login.jmbgValidation.enterJmbg')
        };
    }

    // Ukloni sve razmake i specijalne karaktere
    const cleanJMBG = jmbg.replace(/[\s\-]/g, '');
    
    // Proveri da li je tačno 13 karaktera
    if (cleanJMBG.length !== 13) {
        return {
            isValid: false,
            message: t('login.jmbgValidation.mustBe13Digits')
        };
    }
    
    // Proveri da li su svi karakteri cifre
    if (!/^\d{13}$/.test(cleanJMBG)) {
        return {
            isValid: false,
            message: t('login.jmbgValidation.onlyDigits')
        };
    }

    return {
        isValid: true,
        message: t('login.jmbgValidation.validJmbg'),
        cleanValue: cleanJMBG
    };
};

/**
 * Vraća poruku o šifri na osnovu ispunjenih zahteva
 * @param {object} requirements - Objekat sa zahtevima
 * @param {string} strength - Snaga šifre
 * @param {function} t - i18n translation funkcija
 * @returns {string} - Poruka o šifri
 */
const getPasswordMessage = (requirements, strength, t) => {
    const unmet = [];
    
    if (!requirements.minLength) unmet.push(t ? t('login.passwordStrength.messages.requirements.minLength') : 'minimum 8 karaktera');
    if (!requirements.uppercase) unmet.push(t ? t('login.passwordStrength.messages.requirements.uppercase') : 'veliko slovo');
    if (!requirements.lowercase) unmet.push(t ? t('login.passwordStrength.messages.requirements.lowercase') : 'malo slovo');
    if (!requirements.number) unmet.push(t ? t('login.passwordStrength.messages.requirements.number') : 'broj');
    if (!requirements.special) unmet.push(t ? t('login.passwordStrength.messages.requirements.specialChar') : 'specijalan karakter');
    if (!requirements.noSpaces) unmet.push(t ? t('login.passwordStrength.messages.requirements.noSpaces') : 'bez razmaka');
    if (!requirements.noConsecutive) unmet.push(t ? t('login.passwordStrength.messages.requirements.noConsecutive') : 'bez ponavljajućih karaktera');
    if (!requirements.noCommonPatterns) unmet.push(t ? t('login.passwordStrength.messages.requirements.noCommonPatterns') : 'bez uobičajenih šablona');

    if (unmet.length === 0) {
        return t('login.passwordStrength.messages.excellentPassword');
    }

    return `${t('login.passwordStrength.messages.addRequirements')} ${unmet.join(', ')}`;
};

/**
 * Vraća boju za snagu šifre
 * @param {string} strength - Snaga šifre
 * @returns {string} - CSS boja
 */
export const getPasswordStrengthColor = (strength) => {
    switch (strength) {
        case 'excellent': return '#00ff00'; // Zelena
        case 'good': return '#90EE90';      // Svetlo zelena
        case 'medium': return '#FFD700';    // Zlatna
        case 'weak': return '#FF6B6B';      // Crvena
        default: return '#ccc';             // Siva
    }
};

/**
 * Vraća progres bar za snagu šifre (0-100%)
 * @param {number} score - Score šifre (0-10)
 * @returns {number} - Progres u procentima
 */
export const getPasswordProgress = (score) => {
    return Math.min((score / 10) * 100, 100);
};
