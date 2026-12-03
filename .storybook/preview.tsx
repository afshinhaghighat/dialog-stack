import type { Preview } from '@storybook/react-vite';
import { DialogStackProvider } from '../src';
import '../src/styles.css';
import '../demo/demo.css';

const preview: Preview = {
  decorators: [
    (Story) => (
      <DialogStackProvider>
        <div style={{ padding: '1.5rem', maxWidth: 520 }}>
          <Story />
        </div>
      </DialogStackProvider>
    ),
  ],
  parameters: { layout: 'fullscreen' },
};

export default preview;
