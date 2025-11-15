import React, { useState } from 'react';
import { Box, Button, TextInput, Flex, Field, Typography} from '@strapi/design-system';
import { useNotification, useFetchClient } from '@strapi/strapi/admin';
import { useIntl } from 'react-intl';
import { parseStringPromise } from 'xml2js';

const ImportForm = () => {
  const xmlUrlRegex = /^(https?:\/\/).+\.xml$/i;

  const { toggleNotification } = useNotification();
  const { formatMessage } = useIntl();
  const { post } = useFetchClient();

  const [url, setUrl] = useState<string>("https://cms.amazonaws.com/import.xml");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);

  const validateUrl = (inputUrl: string) => {
    if (!xmlUrlRegex.test(inputUrl)) {
      setError('Please enter a valid XML URL (must end with .xml)');
    } else {
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); 
    try {
      const xmlData = await fetchXmlSheetData(url);

      if (!xmlData) {
        toggleNotification({
          type: 'danger',
          message: 'Failed to fetch XML data',
        });
        setLoading(false);
        return;
      }

      const parsedData = await parseXmlSheetData(xmlData);
      if (parsedData && parsedData.length > 0) {
        const batchSize = 100;

        for (let i = 0, batchNum = 1; i < parsedData.length; i += batchSize, batchNum++) {
          const batch = parsedData.slice(i, i + batchSize);
          try {
            const response = await post('/properties-import/import', {
              properties: batch
            });

            setMessage(`${response.data.message} - Batch ${batchNum}`);
          } catch (error) {
            toggleNotification({
              type: 'danger',
              message: error instanceof Error ? error.message : 'An unknown error occurred while importing a batch',
            });
          }
        }

        setTimeout(() => setMessage(null), 5000);

        toggleNotification({
          type: 'success',
          message: formatMessage({
            id: 'my.message.id',
            defaultMessage: `${parsedData.length} properties imported from XML`,
          }),
        });
      } else {
        toggleNotification({
          type: 'danger',
          message: 'No data found in the provided XML',
        });
      }
      
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      toggleNotification({
        type: 'danger',
        message: errorMessage
      });
    }  finally {
      setLoading(false);
    }
  };

  const fetchXmlSheetData = async (url: string): Promise<string> => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch XML: ${response.statusText}`);
    }
    return await response.text();
  };

  const parseXmlSheetData = async (xml: string): Promise<any[]> => {
    const jsonData = await parseStringPromise(xml, { explicitArray: false });
    return jsonData?.properties?.property || [];
  };

  return (
      <Box 
        padding={6} 
        shadow="filterShadow" 
        background="neutral0" 
        borderRadius="8px" 
      >
        <form onSubmit={handleSubmit}>
            <Field.Root
              id="xml_url_field"
              hint={"Properties XML Url"}
              marginBottom={6}
              width={`50%`}
              error={error}
            >
              <Field.Label>{"XML URL"}</Field.Label>
              <TextInput
                value={url}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setUrl(e.target.value);
                  validateUrl(e.target.value);
                }}
                required
                error={error}
              />
              {error && <Field.Error>{error}</Field.Error>}
              <Field.Hint />
            </Field.Root>
            <Flex>
              <Button type="submit" disabled={loading || !!error} loading={loading} size={`M`}>
                Import XML
              </Button>
              {message && (
                <Typography textColor="success600" style={{ marginLeft: "10px" }}>
                  {message}
                </Typography>
              )}
            </Flex>
        </form>
      </Box>
  );
};

export { ImportForm };


