import { createFileRoute } from "@tanstack/react-router";
import Navbar from "~/components/Navbar/Navbar";
import HeroImage from "~/components/Hero/HeroImage";
import HeroSearch from "~/components/Hero/HeroSearch";
import { fetchHero, type HeroData } from "~/components/Hero/loader";
import DedicatedOffices from "~/components/DedicatedOffices/DedicatedOffices";
import { fetchDedicatedOffices } from "~/components/DedicatedOffices/loader";
import type { DedicatedOffice } from "~/components/DedicatedOffices/types";
import OtherSpaces from "~/components/OtherSpaces/OtherSpaces";
import { fetchOtherSpaces } from "~/components/OtherSpaces/loader";
import type { OtherSpace } from "~/components/OtherSpaces/types";
import MeetingRooms from "~/components/MeetingRooms/MeetingRooms";
import { fetchMeetingRooms, type MeetingRoomsData } from "~/components/MeetingRooms/loader";
import EventSpaces from "~/components/EventSpaces/EventSpaces";
import { fetchEventSpaces, type EventSpacesData } from "~/components/EventSpaces/loader";
import WhyChooseUs from "~/components/WhyChooseUs/WhyChooseUs";
import Enquire from "~/components/Enquire/Enquire";
import Footer from "~/components/Footer/Footer";
import Reviews from "~/components/Reviews/Reviews";
import { fetchReviews } from "~/components/Reviews/loader";
import type { Review } from "~/components/Reviews/types";
import { wp } from "~/lib/wp";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [hero, dedicatedOffices, otherSpaces, meetingRooms, eventSpaces, reviews] = await Promise.all([
      fetchHero(),
      fetchDedicatedOffices(wp),
      fetchOtherSpaces(wp),
      fetchMeetingRooms(),
      fetchEventSpaces(),
      fetchReviews(wp),
    ]);
    return { hero, dedicatedOffices, otherSpaces, meetingRooms, eventSpaces, reviews };
  },
  component: HomePage,
});

function HomePage() {
  const { hero, dedicatedOffices, otherSpaces, meetingRooms, eventSpaces, reviews } = Route.useLoaderData() as {
    hero: HeroData | null;
    dedicatedOffices: DedicatedOffice[];
    otherSpaces: OtherSpace[];
    meetingRooms: MeetingRoomsData | null;
    eventSpaces: EventSpacesData | null;
    reviews: Review[];
  };
  return (
    <main>
      <Navbar />
      {hero && <HeroImage {...hero} />}
      <HeroSearch />
      <DedicatedOffices items={dedicatedOffices} />
      <OtherSpaces items={otherSpaces} />
      {meetingRooms && <MeetingRooms {...meetingRooms} />}
      {eventSpaces && <EventSpaces {...eventSpaces} />}
      <Reviews items={reviews} />
      <WhyChooseUs />
      <Enquire />
      <Footer />
    </main>
  );
}
