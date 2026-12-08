import { CreateTripWizard } from '@/components/trips/CreateTripWizard';
import { normalizeCurrency } from '@/lib/domain';
import { requirePageUser } from '@/lib/shell-data';

export default async function CreateTripPage() {
  const { user, shellUser } = await requirePageUser();
  const pref =
    user.travelPref === 'Cheapest' || user.travelPref === 'Fastest'
      ? user.travelPref
      : 'Balanced';

  return (
    <CreateTripWizard
      userInitials={shellUser.initials}
      userColor={shellUser.avatarColor}
      defaultCurrency={normalizeCurrency(user.defaultCurrency)}
      defaultPref={pref}
    />
  );
}
