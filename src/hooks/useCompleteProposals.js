import { useState, useEffect } from "react";
import { useReadContract, useReadContracts, useWatchContractEvent } from "wagmi";
import { QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI } from "../config/ABI";

const useCompleteProposals = () => {
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const contractAddress = import.meta.env.VITE_QUADRATIC_GOVERNANCE_VOTING_CONTRACT;

    // Get proposal count
    const { data: proposalCount, refetch: refetchCount } = useReadContract({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        functionName: "getProposalCount",
        watch: true,
    });

    // Create contracts array for batch reading all proposals
    const contracts = proposalCount ? Array.from({ length: Number(proposalCount) }, (_, i) => ({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        functionName: "proposals",
        args: [i],
    })) : [];

    // Batch read all proposals
    const { data: proposalsData, refetch: refetchProposals } = useReadContracts({
        contracts,
        query: {
            enabled: !!proposalCount && Number(proposalCount) > 0,
            refetchInterval: 10000, // Refetch every 10 seconds
        },
    });

    // Transform contract data into usable format
    useEffect(() => {
        if (!proposalsData) {
            setLoading(!!proposalCount);
            return;
        }

        setLoading(false);
        
        const transformedProposals = proposalsData.map((result, index) => {
            if (result.status !== 'success' || !result.result) {
                return null;
            }

            const [description, recipient, amount, voteCount, deadline, executed] = result.result;
            
            return {
                id: index,
                description,
                recipient,
                amount: amount.toString(),
                voteCount: Number(voteCount),
                deadline: Number(deadline),
                executed,
                isVoted: false, // This would need to be checked per user
            };
        }).filter(Boolean);

        setProposals(transformedProposals);
    }, [proposalsData, proposalCount]);

    // Listen for ProposalCreated events
    useWatchContractEvent({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        eventName: "ProposalCreated",
        onLogs: (logs) => {
            console.log("ProposalCreated event detected:", logs);
            
            logs.forEach((log) => {
                const { proposalId, description, recipient, amount, deadline } = log.args;
                
                const newProposal = {
                    id: Number(proposalId),
                    description,
                    recipient,
                    amount: amount.toString(),
                    voteCount: 0,
                    deadline: Number(deadline),
                    executed: false,
                    isVoted: false,
                };

                console.log("Adding new proposal to state:", newProposal);
                
                setProposals(prev => {
                    // Check if proposal already exists
                    const exists = prev.some(p => p.id === newProposal.id);
                    if (exists) {
                        console.log("Proposal already exists, skipping");
                        return prev;
                    }
                    
                    console.log("Adding new proposal to list");
                    return [...prev, newProposal];
                });
            });
            
            // Also refetch to ensure consistency
            refetchCount();
            setTimeout(() => refetchProposals(), 2000);
        },
    });

    // Listen for Voted events
    useWatchContractEvent({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        eventName: "Voted",
        onLogs: (logs) => {
            console.log("Voted event detected:", logs);
            
            logs.forEach((log) => {
                const { proposalId, weight } = log.args;
                
                setProposals(prev => prev.map(proposal => 
                    proposal.id === Number(proposalId)
                        ? { ...proposal, voteCount: proposal.voteCount + Number(weight) }
                        : proposal
                ));
            });
        },
    });

    // Listen for Executed events
    useWatchContractEvent({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        eventName: "Executed",
        onLogs: (logs) => {
            console.log("Executed event detected:", logs);
            
            logs.forEach((log) => {
                const { proposalId, success } = log.args;
                
                setProposals(prev => prev.map(proposal => 
                    proposal.id === Number(proposalId)
                        ? { ...proposal, executed: success }
                        : proposal
                ));
            });
        },
    });

    const activeProposals = proposals.filter(
        (proposal) => !proposal.executed && proposal.deadline * 1000 > Date.now()
    );

    const inactiveProposals = proposals.filter(
        (proposal) => proposal.executed || proposal.deadline * 1000 < Date.now()
    );

    return {
        proposals,
        activeProposals,
        inactiveProposals,
        loading,
        error,
        refetch: () => {
            refetchCount();
            refetchProposals();
        },
    };
};

export default useCompleteProposals;
