import { useReadContracts } from "wagmi";
import { QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI } from "../config/ABI";

const useProposalDetails = (proposalIds = []) => {
    const contractAddress = import.meta.env.VITE_QUADRATIC_GOVERNANCE_VOTING_CONTRACT;

    // Create contracts array for batch reading
    const contracts = proposalIds.map(id => ({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        functionName: "proposals",
        args: [id],
    }));

    const { data, isLoading, error, refetch } = useReadContracts({
        contracts,
        watch: true, // Enable automatic re-fetching when data changes
        query: {
            enabled: proposalIds.length > 0,
            refetchInterval: 10000, // Refetch every 10 seconds for live updates
        },
    });

    // Transform the raw contract data into a more usable format
    const proposals = data?.map((result, index) => {
        if (result.status !== 'success' || !result.result) {
            return null;
        }

        const [description, recipient, amount, voteCount, deadline, executed] = result.result;
        
        return {
            id: proposalIds[index],
            description,
            recipient,
            amount: amount.toString(),
            voteCount: Number(voteCount),
            deadline: Number(deadline),
            executed,
            isVoted: false, // This would need to be checked separately per user
        };
    }).filter(Boolean) || [];

    return {
        proposals,
        isLoading,
        error,
        refetch,
    };
};

export default useProposalDetails;
