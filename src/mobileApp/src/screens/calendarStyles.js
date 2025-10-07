import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  naslov: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginVertical: 10,
  },
  kalendar: {
    borderRadius: 16,
    backgroundColor: '#9F78FB',
    paddingBottom: 10,
  },
  listaDogadjaja: {
    marginTop: 16,
    backgroundColor: '#f0f8ff',
    borderRadius: 12,
    padding: 12,
  },
  dogadjajTekst: {
    fontSize: 16,
    marginVertical: 4,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 8,
    padding: 8,
    zIndex: 10,
  },
  backIcon: {
    fontSize: 28,
    color: '#fff',
  },
});

export default styles;
