import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scroll: {
    padding: 16,
  },
  cardCenter: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#d0d0d0",
  },
  balance: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#000",
  },
  subtext: {
    fontSize: 14,
    color: "#777",
    marginVertical: 8,
  },
  button: {
    backgroundColor: "#005D87",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 10,
    alignSelf: "center",
    width: "90%",
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#d0d0d0",
  },
  title: {
    fontWeight: "bold",
    fontSize: 26,
    marginBottom: 12,
    color: "#000",
  },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  txTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#000",
  },
  txDate: {
    fontSize: 13,
    color: "#777",
  },
  txPositive: {
    fontWeight: "bold",
    color: "#009900",
  },
  txNegative: {
    fontWeight: "bold",
    color: "#D00000",
  },
  txDivider: {
    height: 2,
    backgroundColor: "#e0e0e0",
    width: "100%",
    borderRadius: 4,
  },
  txAmountWrapper: {
    justifyContent: "flex-end",
    alignItems: "flex-end",
  },
});

export default styles;
