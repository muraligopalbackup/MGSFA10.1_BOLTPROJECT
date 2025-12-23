export interface PrintOptions {
  contentId: string;
  onBeforePrint?: () => void;
  onAfterPrint?: () => void;
  onError?: (error: Error) => void;
}

export const safePrint = async (options: PrintOptions): Promise<boolean> => {
  const { contentId, onBeforePrint, onAfterPrint, onError } = options;

  try {
    console.log('Starting print process for:', contentId);

    await new Promise(resolve => setTimeout(resolve, 500));

    const printContent = document.getElementById(contentId);
    console.log('Print content element:', printContent);

    if (!printContent) {
      const errorMsg = `Print content with ID "${contentId}" not found`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }

    const contentHtml = printContent.innerHTML;
    console.log('Content length:', contentHtml.length);

    if (contentHtml.length < 100) {
      console.warn('Print content seems too short, might not be fully loaded');
    }

    if (onBeforePrint) {
      onBeforePrint();
    }

    await new Promise<void>((resolve, reject) => {
      const beforePrintHandler = () => {
        console.log('Print dialog opened');
      };

      const afterPrintHandler = () => {
        console.log('Print dialog closed');
        window.removeEventListener('beforeprint', beforePrintHandler);
        window.removeEventListener('afterprint', afterPrintHandler);

        if (onAfterPrint) {
          setTimeout(() => {
            onAfterPrint();
          }, 100);
        }

        resolve();
      };

      window.addEventListener('beforeprint', beforePrintHandler);
      window.addEventListener('afterprint', afterPrintHandler);

      setTimeout(() => {
        try {
          console.log('Triggering window.print()');
          window.print();
        } catch (printError) {
          console.error('window.print() failed:', printError);
          window.removeEventListener('beforeprint', beforePrintHandler);
          window.removeEventListener('afterprint', afterPrintHandler);
          reject(printError);
        }
      }, 500);
    });

    console.log('Print process completed successfully');
    return true;
  } catch (error) {
    console.error('Print error:', error);
    if (onError) {
      onError(error as Error);
    }
    return false;
  }
};

export const exportToPDF = (contentId: string): boolean => {
  try {
    const printContent = document.getElementById(contentId);

    if (!printContent) {
      throw new Error(`Content with ID "${contentId}" not found`);
    }

    window.print();
    return true;
  } catch (error) {
    console.error('PDF export error:', error);
    return false;
  }
};

export const addPrintStyles = (styles: string): HTMLStyleElement => {
  const styleElement = document.createElement('style');
  styleElement.id = 'custom-print-styles';
  styleElement.textContent = styles;
  document.head.appendChild(styleElement);
  return styleElement;
};

export const removePrintStyles = (styleElement: HTMLStyleElement): void => {
  if (styleElement && styleElement.parentNode) {
    styleElement.parentNode.removeChild(styleElement);
  }
};
