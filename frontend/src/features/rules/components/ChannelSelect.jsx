import { useSlackChannels, useDiscordChannels } from '@/shared/hooks/useServices';
import { Select } from '@/shared/components/ui/Input';

export default function ChannelSelect({ platform, value, onChange, error }) {
  const isSlack = platform === 'slack';

  const {
    data: channels,
    isLoading,
    isError,
    error: fetchError,
  } = isSlack ? useSlackChannels() : useDiscordChannels();

  const label = isSlack ? 'Slack Channel' : 'Discord Channel';
  const platformLabel = isSlack ? 'Slack' : 'Discord';

  if (isLoading) {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm text-slate-400">{label}</label>
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5">
          <svg
            className="h-4 w-4 animate-spin text-emerald-400"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-sm text-slate-500">Loading {platformLabel} channels...</span>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm text-slate-400">{label}</label>
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] px-3.5 py-2.5">
          <p className="text-sm text-red-400">
            Could not load {platformLabel} channels: {fetchError?.message || 'Connection failed'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Make sure {isSlack ? 'SLACK_BOT_TOKEN' : 'DISCORD_BOT_TOKEN'} is configured in the backend .env
          </p>
        </div>
      </div>
    );
  }

  if (!channels || channels.length === 0) {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm text-slate-400">{label}</label>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] px-3.5 py-2.5">
          <p className="text-sm text-amber-400">No {platformLabel} channels found</p>
          <p className="mt-1 text-xs text-slate-500">
            {isSlack
              ? 'The bot may not be invited to any channels yet.'
              : 'The bot may not have access to any text channels.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Select
      label={<>{label}<span className="text-red-500 ml-1">*</span></>}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      hint="Required - Select a channel for notifications"
      required
    >
      <option value="">-- Select a channel --</option>
      {channels.map((ch) => (
        <option key={ch.id} value={ch.id}>
          {ch.displayName || `#${ch.name}`}
        </option>
      ))}
    </Select>
  );
}
