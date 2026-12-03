import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within, waitFor } from 'storybook/test';
import { Dialog, DialogClose } from '../src';
import { DeepStack, DismissibleDrawer, NestedConfirmation, RemovedTrigger, RemovedTriggerInDrawer } from '../demo/scenarios';

const meta: Meta = {
  title: 'Dialog Stack',
  parameters: {
    docs: { description: { component: 'Nested native dialogs with focus restoration. See docs/ in the repository.' } },
  },
};
export default meta;
type Story = StoryObj;

const body = () => within(document.body);

/** Drawer → confirmation. Escape closes only the confirmation; focus returns to “Delete project…”. */
export const NestedConfirmationStory: Story = {
  name: 'Nested confirmation',
  render: () => <NestedConfirmation />,
  play: async () => {
    const screen = body();
    await userEvent.click(screen.getByTestId('open-drawer'));
    await userEvent.click(screen.getByTestId('delete-project'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByTestId('delete-project')).toHaveFocus());
  },
};

/** The opener is removed while the dialog is open; focus lands on the list heading (fallbackFocus). */
export const RemovedTriggerStory: Story = {
  name: 'Removed trigger → fallback',
  render: () => <RemovedTrigger />,
  play: async () => {
    const screen = body();
    await userEvent.click(screen.getByTestId('remove-Grace'));
    await userEvent.click(screen.getByTestId('remove-confirm-yes'));
    await waitFor(() => expect(screen.getByTestId('members-heading')).toHaveFocus());
  },
};

/** Removed trigger inside a drawer with no explicit fallback: focus goes to the parent layer. */
export const RemovedTriggerInDrawerStory: Story = {
  name: 'Removed trigger → parent layer',
  render: () => <RemovedTriggerInDrawer />,
};

/** Toggle Escape and backdrop dismissal; unsaved text blocks both. */
export const DismissibleDrawerStory: Story = {
  name: 'Dismissible drawers',
  render: () => <DismissibleDrawer />,
};

/** Unlimited nesting. */
export const DeepStackStory: Story = {
  name: 'Deep stack',
  render: () => <DeepStack />,
};

/** All four drawer placements. */
export const DrawerPlacements: Story = {
  render: () => {
    const [side, setSide] = useState<null | 'left' | 'right' | 'top' | 'bottom'>(null);
    return (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {(['left', 'right', 'top', 'bottom'] as const).map((s) => (
          <button key={s} className="btn" onClick={() => setSide(s)}>
            {s}
          </button>
        ))}
        <Dialog open={side !== null} onClose={() => setSide(null)} variant="drawer" placement={side ?? 'right'} aria-label="Drawer">
          <p>Anchored to the {side} edge.</p>
          <DialogClose className="btn">Close</DialogClose>
        </Dialog>
      </div>
    );
  },
};
