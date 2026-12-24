import {
  Avatar,
  Badge,
  Button,
  Card,
  Shimmer,
  TextField,
  spacing,
  type ShimmerVariant,
} from '@nkzw/design';
import Stack, { VStack } from '@nkzw/stack';
import { profile } from './avatar.js';

const save = () => new Promise<void>((resolve) => setTimeout(resolve, 2400));

export function Loading({
  example,
  loading,
  variant,
}: {
  example: 'profile' | 'form' | 'card';
  loading: boolean;
  variant: ShimmerVariant;
}) {
  const effect = { loading, variant };
  if (example === 'card') {
    return (
      <Card>
        <VStack gap={spacing.stack}>
          <Stack alignCenter between gap={spacing.controls}>
            <Shimmer {...effect}>
              <strong>Design resources</strong>
            </Shimmer>
            <Shimmer {...effect}>
              <Badge>Shared</Badge>
            </Shimmer>
          </Stack>
          <Shimmer {...effect}>
            <span className="nkzw-muted">Icons, typefaces and color palettes</span>
          </Shimmer>
        </VStack>
      </Card>
    );
  }
  if (example === 'form') {
    return (
      <VStack gap={spacing.stack}>
        <Shimmer {...effect}>
          <TextField aria-label="Display name" defaultValue={profile.name} />
        </Shimmer>
        <Stack end>
          <Button action={save} disabled={loading} shimmer={variant}>
            Save changes
          </Button>
        </Stack>
      </VStack>
    );
  }
  return (
    <Stack alignCenter gap={spacing.stack}>
      <Shimmer {...effect}>
        <Avatar {...profile} size="large" />
      </Shimmer>
      <VStack alignStart flex1 gap={spacing.label}>
        <Shimmer {...effect}>
          <strong>{profile.name}</strong>
        </Shimmer>
        <Shimmer {...effect}>
          <span className="nkzw-muted">Administrator</span>
        </Shimmer>
      </VStack>
      <Shimmer {...effect}>
        <Badge>Owner</Badge>
      </Shimmer>
    </Stack>
  );
}
