import { useWaitForTransactionReceipt } from "wagmi";
import { toast } from "sonner";
import { useEffect } from "react";

const useTransactionStatus = (txHash, onSuccess, onError) => {
    const { 
        data: receipt, 
        isLoading, 
        isSuccess, 
        isError, 
        error 
    } = useWaitForTransactionReceipt({
        hash: txHash,
        query: {
            enabled: !!txHash,
        }
    });

    useEffect(() => {
        if (isSuccess && receipt) {
            console.log("Transaction confirmed:", receipt);
            toast.success("Transaction confirmed!", {
                description: "Your transaction has been successfully processed.",
            });
            onSuccess?.(receipt);
        }
    }, [isSuccess, receipt, onSuccess]);

    useEffect(() => {
        if (isError && error) {
            console.error("Transaction failed:", error);
            toast.error("Transaction failed", {
                description: error.message || "Transaction was not successful.",
            });
            onError?.(error);
        }
    }, [isError, error, onError]);

    return {
        receipt,
        isLoading,
        isSuccess,
        isError,
        error,
    };
};

export default useTransactionStatus;
