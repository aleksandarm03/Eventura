import { StyleSheet, Dimensions } from "react-native";

const windowHeight = Dimensions.get("window").height;

export default StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    justifyContent: "space-between",
    alignItems: "center",
  },
  ticketHeader: {
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
    position: "relative",
  },
  backIcon: {
    position: "absolute",
    left: 0,
    top: -4,
    margin: 0,
    padding: 0,
    zIndex: 10,
  },
  ticketCode: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 6,
    textAlign: "center",
  },
  eventImage: {
    width: "100%",
    height: windowHeight * 0.18, // oko 18% visine ekrana
    borderRadius: 10,
    marginBottom: 8,
  },
  textInfo: {
    alignItems: "center",
    marginBottom: 6,
  },
  location: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 2,
  },
  address: {
    fontSize: 14,
    color: "#555",
    textAlign: "center",
    marginBottom: 2,
  },
  datetime: {
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
  },
  qrContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 12,
  },
  textBelowQR: {
    alignItems: "center",
    marginBottom: 10,
  },
  subtext: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#000",
    textAlign: "center",
    marginBottom: 4,
  },
  price: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#000",
    textAlign: "center",
  },
  pdvNote: {
    fontSize: 13,
    fontWeight: "500",
    color: "#444",
    textAlign: "center",
    marginTop: 4,
  },
  logoRow: {
    flexDirection: "row",
    justifyContent: "center",
    width: "70%",
    marginBottom: 10,
  },
  logoSmall: {
    width: 90,
    height: 30,
  },
  organizerText: {
    fontSize: 13,
    color: "#333",
    textAlign: "center",
    marginBottom: 6,
  },
});
