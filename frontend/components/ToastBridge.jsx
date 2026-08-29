'use client';
import { useEffect } from 'react';
import { useDisaster } from '../context/DisasterContext';
import { useToast } from './ToastNotification';

/**
 * Bridge component that connects DisasterContext's registerToast
 * to the ToastProvider's addToast function.
 * Must be rendered inside both providers.
 */
export function ToastBridge() {
  const { registerToast } = useDisaster();
  const { addToast } = useToast();

  useEffect(() => {
    registerToast(addToast);
  }, [registerToast, addToast]);

  return null;
}
