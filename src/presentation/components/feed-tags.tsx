import { useCallback } from 'react';
import { Card, PrimaryButton } from './ui';
import { Copy, Rows, Title } from './feature-ui';
import { RemoteState, useRemote } from './remote-data';
import { useApplication } from '../providers/application-provider';

export function FeedTags({
  sport,
  sports,
  onPick,
}: {
  sport: string;
  sports?: string[];
  onPick: (tag: string) => void;
}) {
  const { social } = useApplication();
  const sportsKey = sports?.join(',') || sport;
  const remote = useRemote(
    useCallback(
      () => social.workspace.trendingTags(sportsKey ? sportsKey.split(',') : []),
      [social, sportsKey],
    ),
  );
  return (
    <Card>
      <Title>Chủ đề được quan tâm</Title>
      <RemoteState remote={remote}>
        <Rows>
          {remote.data?.map((t) => (
            <PrimaryButton
              key={t.tag}
              label={`#${t.tag} (${t.postCount})`}
              variant="ghost"
              onPress={() => onPick(t.tag)}
            />
          ))}
        </Rows>
        {!remote.data?.length ? <Copy>Chưa có chủ đề nổi bật.</Copy> : null}
      </RemoteState>
    </Card>
  );
}
export function HashtagSuggestions({
  text,
  onChange,
}: {
  text: string;
  onChange: (text: string) => void;
}) {
  const { social } = useApplication();
  const remote = useRemote(useCallback(() => social.workspace.tagSuggestions(), [social]));
  const match = /(?:^|\s)#([^\s#]*)$/.exec(text);
  if (!match) return null;
  const query = match[1]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const options =
    remote.data
      ?.filter((t) =>
        t.tag
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .startsWith(query),
      )
      .slice(0, 6) ?? [];
  return (
    <Rows>
      {options.map((t) => (
        <PrimaryButton
          key={t.tag}
          label={`#${t.tag}`}
          variant="ghost"
          onPress={() => onChange(text.replace(/#[^\s#]*$/, `#${t.tag} `))}
        />
      ))}
    </Rows>
  );
}
