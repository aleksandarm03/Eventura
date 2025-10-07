import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import useToast from '../hooks/useToast';
import config from '../config.js';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../context/UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = config.BASE_URL;

export default function OrganizerScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const processingRef = useRef(false);
  const lastScanRef = useRef({ token: null, ts: 0 });
  const toast = useToast();
  const navigation = useNavigation();
  const { userData } = useUser();

  useEffect(() => {
    if (!permission) return;
    setHasPermission(permission.granted);
  }, [permission]);

  const handleBarCodeScanned = async ({ data }) => {
    if (processingRef.current || scanned) return;
    try {
      processingRef.current = true;
      setScanned(true);
      // data može već sadržati kompletan URL sa tokenom ili samo token
      let token = data;
      const match = /[?&]token=([^&]+)/.exec(data);
      if (match) token = decodeURIComponent(match[1]);

      // Ignore duplicate scans of the same token within 5 seconds
      const now = Date.now();
      if (lastScanRef.current.token === token && now - lastScanRef.current.ts < 5000) {
        return;
      }
      lastScanRef.current = { token, ts: now };

      // check-in prvo (prioritet: proveri ovlašćenje organizatora pre poruke o iskorišćenoj karti)
      const tokenJwt = await AsyncStorage.getItem('token');
      const checkRes = await fetch(`${API_BASE_URL}/api/Ticket/qr/check-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenJwt}`
        },
        body: JSON.stringify({ token })
      });
      const checkJson = await checkRes.json().catch(() => ({}));
      // 403 -> nije organizator
      if (checkRes.status === 403 || checkJson.status === 'forbidden') {
        toast.showError('Zabranjeno', checkJson.message || 'Niste organizator ovog događaja');
        setScanned(false);
        return;
      }
      // 401 -> nije prijavljen
      if (checkRes.status === 401) {
        toast.showError('Prijava', 'Morate biti prijavljeni da biste skenirali karte');
        setScanned(false);
        return;
      }
      if (!checkRes.ok) {
        // 400/404 -> nevažeći token ili karta
        toast.showError('Neuspešno', checkJson.message || 'Nevažeći kod');
        setScanned(false);
        return;
      }

      if (checkJson.status === 'checked_in') {
        toast.showSuccess('Uspešna validacija', checkJson.message || 'Karta je validirana');
      } else if (checkJson.status === 'used') {
        toast.showWarning('Karta iskorišćena', checkJson.message || 'Ova karta je već skenirana');
      } else {
        toast.showError('Neuspešno', checkJson.message || 'Nepoznat status');
      }
    } catch (e) {
      console.error('Scanner error:', e);
      toast.showError('Greška', e?.message || 'Došlo je do greške pri skeniranju');
    } finally {
      setTimeout(() => {
        setScanned(false);
        processingRef.current = false;
      }, 1500);
    }
  };

  if (hasPermission === null) {
    return <View style={styles.center}><Text>Traženje dozvole za kameru...</Text></View>;
  }
  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.permissionTitle}>Nema dozvole za kameru</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.permissionButton}>
          <Text style={styles.permissionButtonText}>Dozvoli korišćenje kamere</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <CameraView
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        style={{ flex: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12
  },
  permissionButton: {
    backgroundColor: '#0ea5e9',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700'
  }
});


