import { isNameValid } from '@labrute/core';
import { Search } from '@mui/icons-material';
import {
  IconButton, InputAdornment, OutlinedInput, Tooltip,
} from '@mui/material';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAlert } from '../hooks/useAlert';

export const BruteSearch = () => {
  const Alert = useAlert();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');

  // Search brute name
  const searchBrute = () => {
    if (!search) {
      return;
    }

    if (!isNameValid(search)) {
      Alert.open('error', t('invalidName'));

      return;
    }

    navigate(`/${search}/cell`);
    setSearch('');
  };

  return (
    <OutlinedInput
      size="small"
      color="info"
      placeholder={t('searchBrute')}
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      onKeyUp={(e) => e.key === 'Enter' && searchBrute()}
      sx={{
        pr: 0.5,
        width: 210,
        height: 38,
        bgcolor: '#1F2630',
        color: '#F2F5F9',
        borderRadius: 1.5,
        fontSize: 13.5,
        fontWeight: 600,
        '.MuiInputBase-input': {
          px: 1.25,
          py: 0.5,
          color: '#F2F5F9',
          '&::placeholder': {
            color: '#A9B6C6',
            opacity: 1,
          },
        },
        '.MuiOutlinedInput-notchedOutline': {
          borderColor: '#556275',
          borderWidth: '1.5px',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: '#8CA0BA',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: '#D4AF37',
        },
      }}
      endAdornment={(
        <Tooltip title={t('searchBrute')}>
          <InputAdornment position="end">
            <IconButton
              aria-label={t('searchBrute')}
              onClick={searchBrute}
              sx={{
                color: '#F2F5F9',
                '&:hover': {
                  color: '#FFD54F',
                },
              }}
              edge="end"
            >
              <Search />
            </IconButton>
          </InputAdornment>
        </Tooltip>
      )}
    />
  );
};
