import EventsAgenda from '../components/EventsAgenda.tsx'

export default function Page() {
  return <EventsAgenda eventsUrl={`${process.env.BASE_PATH || ''}/events.json`} />
}
