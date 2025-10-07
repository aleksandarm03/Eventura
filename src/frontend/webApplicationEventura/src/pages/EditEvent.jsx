import React from 'react';
import { useParams } from 'react-router-dom';
import EditEventContent from '../Components/EditEventContent';

export default function EditEvent() {
  const { eventId } = useParams();
  return <EditEventContent eventId={eventId} />;
} 