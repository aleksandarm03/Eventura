import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import EmployeeListScreen from "./screens/EmployeeListScreen";
import EmployeeFormScreen from "./screens/EmployeeFormScreen";
import EmployeeEditScreen from "./screens/EmployeeEditScreen";
import EmployeeDetailsScreen from './screens/EmployeeDetailsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Employees">
        <Stack.Screen
          name="Employees"
          component={EmployeeListScreen}
          options={{ title: 'Lista Zaposlenih' }}
        />
        <Stack.Screen
          name="AddEmployee"
          component={EmployeeFormScreen}
          options={{ title: 'Dodaj Novog Zaposlenog' }}
        />
        <Stack.Screen
          name="EditEmployee"
          component={EmployeeEditScreen}
          options={{ title: 'Izmeni Podatke' }}
        />
        <Stack.Screen
          name="EmployeeDetails"
          component={EmployeeDetailsScreen}
          options={{ title: 'Detalji o Zaposlenom' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
