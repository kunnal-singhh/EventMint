import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { organization } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {organization?.name || 'Organization'} Dashboard
          </h1>
          <p className="text-sm text-zinc-500">
            Authentication is active. Module 2 will populate your event metrics and registrations here.
          </p>
        </div>
      </div>
    </div>
  );
}
