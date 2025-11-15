import { Main, Box, Typography } from '@strapi/design-system';
import { FormattedMessage } from 'react-intl';

import { getTranslation } from '../utils/getTranslation';
import { ImportForm } from './ImportForm';

const HomePage = () => {
  return (
    <Main>
      <Box padding={6}>
        <Typography variant="alpha" as="h1">
          <FormattedMessage
            id="title"
            defaultMessage="XML Properties Import"
          />
        </Typography>
        <Typography variant="epsilon" textColor="neutral600">
          <FormattedMessage
            id="title"
            defaultMessage="Submit a URL to import Properties data into the database."
          />
        </Typography>

        <Box marginTop={4}>
          <ImportForm />
        </Box>
      </Box>
    </Main>
  );
};

export { HomePage };
