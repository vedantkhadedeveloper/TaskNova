import { Link } from 'react-router';
import { Compass } from 'lucide-react';
import { Page } from '@/components/Page';
import { EmptyState } from '@/components/ui/misc';

export function NotFoundPage() {
  return (
    <Page title="Not found">
      <EmptyState
        icon={<Compass />}
        title="This page does not exist"
        action={
          <Link to="/today" className="text-sm font-medium text-accent-600 hover:underline dark:text-accent-400">
            Go to Today
          </Link>
        }
      />
    </Page>
  );
}
