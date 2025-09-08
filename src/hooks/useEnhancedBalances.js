import { useBalance, useReadContract } from "wagmi";
import { erc20Abi } from "viem";

const useEnhancedBalances = (address, tokenAddress) => {
    // ETH balance with polling for live updates
    const { 
        data: ethBalance, 
        isLoading: ethLoading, 
        error: ethError,
        refetch: refetchEth 
    } = useBalance({ 
        address,
        query: {
            enabled: !!address,
            refetchInterval: 5000, // Refetch every 5 seconds for live updates
            staleTime: 0, // Always consider data stale to ensure fresh fetches
        }
    });

    // Token balance with polling for live updates
    const { 
        data: tokenBalance, 
        isLoading: tokenLoading, 
        error: tokenError,
        refetch: refetchToken 
    } = useReadContract({
        address: tokenAddress,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: address ? [address] : undefined,
        query: {
            enabled: !!address && !!tokenAddress,
            refetchInterval: 5000, // Refetch every 5 seconds for live updates
            staleTime: 0, // Always consider data stale to ensure fresh fetches
        }
    });

    // Token metadata for better display
    const { data: tokenSymbol } = useReadContract({
        address: tokenAddress,
        abi: erc20Abi,
        functionName: "symbol",
        query: {
            enabled: !!tokenAddress,
        }
    });

    const { data: tokenDecimals } = useReadContract({
        address: tokenAddress,
        abi: erc20Abi,
        functionName: "decimals",
        query: {
            enabled: !!tokenAddress,
        }
    });

    const refetchAll = () => {
        refetchEth();
        refetchToken();
    };

    return {
        ethBalance,
        tokenBalance,
        tokenSymbol,
        tokenDecimals,
        isLoading: ethLoading || tokenLoading,
        error: ethError || tokenError,
        refetch: refetchAll,
    };
};

export default useEnhancedBalances;
