import { MD3LightTheme as DefaultTheme } from "react-native-paper";

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: "#006699",     // plava pozadina / osnovna boja
    onPrimary: "#FFFFFF",
    surface: "#FFFFFF",     // bela polja i primarno dugme
    secondary: "#1B2530",   // tamno dugme
    onSecondary: "#FFFFFF",
  },
  roundness: 8,
};

export default theme;
