import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { booking, CABINS, mission, quote } from '../../test/fixtures'
import { fail, fakeApi, ok } from '../../test/fakeApi'
import { ReserveSection } from './ReserveSection'

function renderSection() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={client}>
      <ReserveSection />
    </QueryClientProvider>,
  )
  return { user }
}

const defaultRoutes = () => ({
  'GET /api/missions': ok([mission(), mission({ id: 'vo-02', name: 'Flight VO-02', launchDate: '2031-03-28', returnDate: '2031-04-04', cabinsAvailable: 0 })]),
  'GET /api/missions/:id/cabins': ok(CABINS),
  'POST /api/bookings/quote': ok(quote()),
  'POST /api/bookings': ok(booking(), 201),
})

async function chooseMissionAndCabin(user: UserEvent, cabinName = /Panorama Suite/) {
  await user.click(await screen.findByRole('radio', { name: /Flight VO-01/ }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await user.click(await screen.findByRole('radio', { name: cabinName }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await screen.findByRole('heading', { name: "Who's flying?" })
}

async function fillGuestDetails(user: UserEvent, dateOfBirth = '1990-05-17') {
  await user.type(screen.getByLabelText('Email'), 'ada@example.com')
  await user.type(screen.getByLabelText('Phone'), '+44 20 7946 0958')
  await user.type(screen.getByLabelText('First name'), 'Ada')
  await user.type(screen.getByLabelText('Last name'), 'Lovelace')
  await user.type(screen.getByLabelText('Date of birth'), dateOfBirth)
  await user.selectOptions(screen.getByLabelText('Nationality'), 'GB')
}

afterEach(() => vi.unstubAllGlobals())

describe('ReserveSection', () => {
  it('completes the flow: mission → cabin → guests → confirmation → success', async () => {
    const api = fakeApi(defaultRoutes())
    const { user } = renderSection()

    // Step 1 — loading, then missions; sold-out missions can't be picked.
    expect(screen.getByLabelText('Loading departures')).toBeInTheDocument()
    expect(await screen.findByRole('radio', { name: /Flight VO-02/ })).toBeDisabled()
    const continueButton = screen.getByRole('button', { name: 'Continue' })
    expect(continueButton).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: /Flight VO-01/ }))
    await user.click(continueButton)

    // Step 2 — cabins for the party size.
    await screen.findByRole('heading', { name: 'Choose your suite' })
    expect(await screen.findByRole('radio', { name: /Orbit Suite/ })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Add a traveller' }))
    await waitFor(() => expect(screen.getByRole('radio', { name: /Orbit Suite/ })).toBeDisabled())
    expect(api.calls('GET /api/missions/vo-01/cabins').at(-1)?.query.get('guests')).toBe('2')
    await user.click(screen.getByRole('button', { name: 'Remove a traveller' }))
    await user.click(await screen.findByRole('radio', { name: /Panorama Suite/ }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // Step 3 — guest details.
    await screen.findByRole('heading', { name: "Who's flying?" })
    await fillGuestDetails(user)
    await user.type(screen.getByLabelText('Special requests (optional)'), 'Window seat')
    await user.click(screen.getByRole('button', { name: 'Review reservation' }))

    // Step 4 — confirmation shows the server quote.
    await screen.findByRole('heading', { name: 'Review and confirm' })
    expect(screen.getByText('$486,000')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirm reservation' }))

    // Success.
    expect(await screen.findByRole('heading', { name: 'Your week aboard Veyra Station is reserved.' })).toBeInTheDocument()
    expect(screen.getByText('NX-7KQ4ZP')).toBeInTheDocument()

    const expectedRequest = {
      missionId: 'vo-01',
      cabinId: 'panorama-suite',
      contact: { email: 'ada@example.com', phone: '+44 20 7946 0958' },
      guests: [{ firstName: 'Ada', lastName: 'Lovelace', dateOfBirth: '1990-05-17', nationality: 'GB' }],
      specialRequests: 'Window seat',
    }
    expect(api.calls('POST /api/bookings/quote')[0].body).toEqual(expectedRequest)
    expect(api.calls('POST /api/bookings')[0].body).toEqual(expectedRequest)

    // Start over.
    await user.click(screen.getByRole('button', { name: 'Make another reservation' }))
    expect(await screen.findByRole('heading', { name: 'Choose your departure' })).toBeInTheDocument()
  })

  it('shows an error with retry when missions fail to load', async () => {
    const api = fakeApi({ ...defaultRoutes(), 'GET /api/missions': fail(500, 'INTERNAL_ERROR', 'Something went wrong') })
    const { user } = renderSection()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("We couldn't load the departure schedule")

    api.set('GET /api/missions', ok([mission()]))
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('radio', { name: /Flight VO-01/ })).toBeInTheDocument()
  })

  it('shows an empty state when no missions are open', async () => {
    fakeApi({ ...defaultRoutes(), 'GET /api/missions': ok([]) })
    renderSection()
    expect(await screen.findByText('No departures are open for reservation right now')).toBeInTheDocument()
  })

  it('validates guest details in the browser before calling the API', async () => {
    const api = fakeApi(defaultRoutes())
    const { user } = renderSection()
    await chooseMissionAndCabin(user)

    await user.click(screen.getByRole('button', { name: 'Review reservation' }))

    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('First name is required')).toBeInTheDocument()
    expect(screen.getByText('Select a nationality')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(api.calls('POST /api/bookings/quote')).toHaveLength(0)
  })

  it('rejects guests under 18 on launch day without calling the API', async () => {
    const api = fakeApi(defaultRoutes())
    const { user } = renderSection()
    await chooseMissionAndCabin(user)

    await fillGuestDetails(user, '2015-01-01')
    await user.click(screen.getByRole('button', { name: 'Review reservation' }))

    expect(await screen.findByText('Guests must be at least 18 on launch day')).toBeInTheDocument()
    expect(api.calls('POST /api/bookings/quote')).toHaveLength(0)
  })

  it('shows server-side field errors next to the field', async () => {
    fakeApi({
      ...defaultRoutes(),
      'POST /api/bookings/quote': fail(400, 'VALIDATION_ERROR', 'Request validation failed', [
        { path: ['contact', 'phone'], message: 'Server says this phone is invalid' },
      ]),
    })
    const { user } = renderSection()
    await chooseMissionAndCabin(user)
    await fillGuestDetails(user)
    await user.click(screen.getByRole('button', { name: 'Review reservation' }))

    expect(await screen.findByText('Server says this phone is invalid')).toBeInTheDocument()
    expect(screen.getByLabelText('Phone')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sends the user back to pick another cabin when it sells out during confirmation', async () => {
    fakeApi({ ...defaultRoutes(), 'POST /api/bookings': fail(409, 'CABIN_SOLD_OUT', 'Panorama Suite is sold out') })
    const { user } = renderSection()
    await chooseMissionAndCabin(user)
    await fillGuestDetails(user)
    await user.click(screen.getByRole('button', { name: 'Review reservation' }))
    await user.click(await screen.findByRole('button', { name: 'Confirm reservation' }))

    expect(await screen.findByRole('heading', { name: 'Choose your suite' })).toBeInTheDocument()
    expect(screen.getByText(/fully booked for this departure/)).toBeInTheDocument()

    // Previously entered guest details are kept.
    await user.click(await screen.findByRole('radio', { name: /Commander Suite/ }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByLabelText('Email')).toHaveValue('ada@example.com')
  })

  it('keeps the user on the confirmation step with a retry when submission fails unexpectedly', async () => {
    const api = fakeApi({ ...defaultRoutes(), 'POST /api/bookings': fail(500, 'INTERNAL_ERROR', 'Something went wrong') })
    const { user } = renderSection()
    await chooseMissionAndCabin(user)
    await fillGuestDetails(user)
    await user.click(screen.getByRole('button', { name: 'Review reservation' }))
    await user.click(await screen.findByRole('button', { name: 'Confirm reservation' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Your reservation wasn't completed")

    api.set('POST /api/bookings', ok(booking(), 201))
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('NX-7KQ4ZP')).toBeInTheDocument()
  })

  it('lets the user go back via the stepper and keeps their choices', async () => {
    fakeApi(defaultRoutes())
    const { user } = renderSection()
    await chooseMissionAndCabin(user)

    await user.click(screen.getByRole('button', { name: 'Back to step 1: Mission date' }))
    expect(await screen.findByRole('radio', { name: /Flight VO-01/ })).toBeChecked()
  })
})
