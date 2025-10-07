import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Dimensions,
    TouchableOpacity,
    StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const CustomToast = ({ 
    visible, 
    title, 
    message, 
    type = 'info', 
    duration = 4000, 
    onClose 
}) => {
    const navigation = useNavigation();
    const translateY = useRef(new Animated.Value(-100)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();

            const timer = setTimeout(() => {
                hideToast();
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [visible, duration]);

    const hideToast = () => {
        Animated.parallel([
            Animated.timing(translateY, {
                toValue: -100,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }),
        ]).start(() => {
            onClose?.();
        });
    };

    const handlePressToast = () => {
        hideToast();
        navigation.navigate("Notifications");
    };

    const getToastStyle = () => {
        switch (type) {
            case 'success': return { backgroundColor: '#4CAF50', icon: 'checkmark-circle', iconColor: '#fff' };
            case 'error': return { backgroundColor: '#F44336', icon: 'close-circle', iconColor: '#fff' };
            case 'warning': return { backgroundColor: '#FF9800', icon: 'warning', iconColor: '#fff' };
            case 'info': return { backgroundColor: '#2196F3', icon: 'information-circle', iconColor: '#fff' };
            case 'ticket_confirmation': return { backgroundColor: '#2196F3', icon: 'ticket', iconColor: '#fff' };
            case 'event_reminder': return { backgroundColor: '#9C27B0', icon: 'time', iconColor: '#fff' };
            case 'event_update': return { backgroundColor: '#607D8B', icon: 'megaphone', iconColor: '#fff' };
            case 'custom_type': return { backgroundColor: '#795548', icon: 'settings', iconColor: '#fff' };
            default: return { backgroundColor: '#2196F3', icon: 'information-circle', iconColor: '#fff' };
        }
    };

    const toastStyle = getToastStyle();
    if (!visible) return null;

    return (
        <>
            <StatusBar barStyle="light-content" />
            <Animated.View
                style={[
                    styles.container,
                    {
                        backgroundColor: toastStyle.backgroundColor,
                        transform: [{ translateY }],
                        opacity,
                    },
                ]}
            >
                <TouchableOpacity 
                    style={styles.content} 
                    activeOpacity={0.9} 
                    onPress={handlePressToast}
                >
                    <View style={styles.iconContainer}>
                        <Ionicons 
                            name={toastStyle.icon} 
                            size={24} 
                            color={toastStyle.iconColor} 
                        />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">{title}</Text>
                        <Text style={styles.message} numberOfLines={2} ellipsizeMode="tail">{message}</Text>
                    </View>
                    <TouchableOpacity 
                        onPress={(e) => {
                            e.stopPropagation();
                            hideToast();
                        }} 
                        style={styles.closeButton}
                    >
                        <Ionicons name="close" size={20} color="#fff" />
                    </TouchableOpacity>
                </TouchableOpacity>
            </Animated.View>
        </>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        paddingTop: 16,
        paddingHorizontal: 16,
        paddingBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 12,
        padding: 16,
        height: 80, // Fiksna visina umesto minHeight
        width: width - 32, // Fiksna širina (ekran minus padding)
        alignSelf: 'center', // Centriranje
    },
    iconContainer: {
        marginRight: 12,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0, // Sprečava smanjenje ikone
    },
    textContainer: {
        flex: 1,
        marginRight: 8,
        justifyContent: 'center', // Centriranje teksta vertikalno
    },
    title: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    message: {
        color: '#fff',
        fontSize: 14,
        opacity: 0.9,
        lineHeight: 18,
    },
    closeButton: {
        padding: 4,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        flexShrink: 0, // Sprečava smanjenje dugmeta
    },
});

export default CustomToast;
