import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMobileAuth } from '../context/AuthContext';

export function LoginScreen({ navigation }: any) {
  const { login } = useMobileAuth();
  const [email, setEmail] = useState('patient@demo.mediprofile.in');
  const [password, setPassword] = useState('Patient@2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Unable to sign in. Verify backend URL and credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>LD Med-CARD</Text>
      <Text style={styles.subtitle}>Lifetime Digital Med Cards · One Secure Health Record.</Text>

      <View style={styles.card}>
        <Text style={styles.heading}>Patient Sign In</Text>
        {Boolean(error) && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>Sign In</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('Register')}>
          <Text style={styles.linkText}>New patient? Create your Medi-ID</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate('EmergencyScanner')}>
          <Text style={styles.secondaryBtnText}>Scan Emergency QR (Responder Mode)</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

export function RegisterScreen({ navigation }: any) {
  const { registerPatient } = useMobileAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1995-06-15');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setError('');
    setLoading(true);
    try {
      await registerPatient({
        fullName,
        email,
        phone,
        dateOfBirth,
        bloodGroup,
        address: 'Registered via Android App',
        emergencyContactName,
        emergencyContactPhone,
        password,
      });
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>Create Medi-ID</Text>
      <View style={styles.card}>
        {Boolean(error) && <Text style={styles.error}>{error}</Text>}
        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />
        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" />
        <Text style={styles.label}>Mobile Number</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} />
        <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={dateOfBirth} onChangeText={setDateOfBirth} />
        <Text style={styles.label}>Blood Group</Text>
        <TextInput style={styles.input} value={bloodGroup} onChangeText={setBloodGroup} />
        <Text style={styles.label}>Emergency Contact Name</Text>
        <TextInput style={styles.input} value={emergencyContactName} onChangeText={setEmergencyContactName} />
        <Text style={styles.label}>Emergency Contact Phone</Text>
        <TextInput style={styles.input} value={emergencyContactPhone} onChangeText={setEmergencyContactPhone} />
        <Text style={styles.label}>Password (min 8 chars)</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>Register & Issue Medi-ID</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.linkText}>Back to Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F8FAFC', padding: 20, justifyContent: 'center' },
  brand: { fontSize: 26, fontWeight: '800', color: '#0F4C81', textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#475569', textAlign: 'center', marginTop: 6, marginBottom: 24 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20, borderWidth: 1, borderColor: '#E2E8F0' },
  heading: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 4, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#0F172A' },
  primaryBtn: { backgroundColor: '#0F4C81', borderRadius: 8, paddingVertical: 13, alignItems: 'center', marginTop: 18 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  secondaryBtn: { borderWidth: 1, borderColor: '#0D9488', borderRadius: 8, paddingVertical: 11, alignItems: 'center', marginTop: 12 },
  secondaryBtnText: { color: '#0D9488', fontWeight: '700', fontSize: 13 },
  linkBtn: { marginTop: 14, alignItems: 'center' },
  linkText: { color: '#0F4C81', fontSize: 13, fontWeight: '600' },
  error: { color: '#B91C1C', backgroundColor: '#FEF2F2', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 8 },
});
