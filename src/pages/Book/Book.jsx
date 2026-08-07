import React from "react";
import { useParams } from "react-router-dom";
import BookingFlow from "../../components/BookingFlow/BookingFlow";

/*
 * /book and /book/:serviceId — the full-page booking funnel.
 * The flow itself lives in <BookingFlow> so it can be reused inside the
 * service page's "Book Job" card (variant="card"). This route renders the
 * full-page variant.
 */
export default function Book() {
  const { serviceId } = useParams();
  return <BookingFlow variant="page" initialServiceId={serviceId} />;
}
