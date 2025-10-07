import { Pressable, Text, StyleSheet } from "react-native";

export default function Dugme({title, onPress, color = "#5dbea3"}) {
    return (
        <Pressable 
            onPress={onPress}
            style={({ pressed }) => [
                styles.button,
                {backgroundColor: color, opacity: pressed ? 0.8 : 1},
            ]}
        >
            <Text style={styles.text}>{title}</Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    button: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        alignItems: "center",
        marginTop: 16,
        marginBottom: 16,
    },
    text: {
        color: "white",
        fontWeight: "bold",
        fontSize: 16,
    },
})