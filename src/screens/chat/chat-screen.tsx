import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { FormTextInput } from "@/components/form-text-input";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { messageSchema, type MessageFormValues } from "@/lib/validators";
import { sendTripMessage } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

export function ChatScreen({ tripId }: { tripId: string }) {
  const profile = useCurrentProfile();
  const trip = useUniRideStore((state) =>
    state.trips.find((item) => item.id === tripId),
  );
  const messages = useUniRideStore((state) =>
    state.messages.filter((message) => message.trip_id === tripId),
  );
  const bookings = useUniRideStore((state) =>
    state.bookings.filter((booking) => booking.trip_id === tripId),
  );
  const { control, handleSubmit, reset } = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: { message: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!profile || !trip) {
      return;
    }

    const passengerId =
      bookings.find((booking) => booking.passenger_id !== profile.id)
        ?.passenger_id ?? profile.id;
    const receiverId =
      profile.id === trip.driver_id ? passengerId : trip.driver_id;

    await sendTripMessage({
      sender_id: profile.id,
      receiver_id: receiverId,
      trip_id: trip.id,
      message: values.message,
    });

    reset();
  });

  if (!trip) {
    return <AppScreen title="Chat" subtitle="Trip not found." />;
  }

  return (
    <AppScreen
      title="Real-time chat"
      subtitle={`${trip.pickup_point} → ${trip.destination}`}
    >
      <SectionTitle
        title="Conversation"
        action={`${messages.length} messages`}
      />
      <ScrollView contentContainerStyle={styles.thread}>
        {messages.map((message) => {
          const mine = message.sender_id === profile?.id;
          return (
            <Card
              key={message.id}
              style={[styles.bubble, mine ? styles.mine : styles.theirs]}
            >
              <Card.Content>
                <Text variant="bodyMedium" style={styles.message}>
                  {message.message}
                </Text>
              </Card.Content>
            </Card>
          );
        })}
      </ScrollView>
      <View style={styles.composer}>
        <FormTextInput
          control={control}
          name="message"
          label="Type a message"
          multiline
          numberOfLines={3}
          autoCapitalize="sentences"
        />
        <Button
          mode="contained"
          onPress={onSubmit}
          buttonColor={universityBrand.primary}
        >
          Send
        </Button>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  thread: {
    gap: 12,
    paddingBottom: 20,
  },
  bubble: {
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    maxWidth: "92%",
  },
  mine: {
    alignSelf: "flex-end",
    backgroundColor: "rgba(20, 86, 209, 0.10)",
  },
  theirs: {
    alignSelf: "flex-start",
  },
  message: {
    color: "#20314E",
  },
  composer: {
    gap: 10,
  },
});
