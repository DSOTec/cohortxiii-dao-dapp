import AppLayout from "./components/Layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProposalCard from "./components/ProposalCard";
import useChairPerson from "./hooks/useChairPerson";
import useCompleteProposals from "./hooks/useCompleteProposals";

function App() {
    const chairPerson = useChairPerson();
    const { activeProposals, inactiveProposals, loading, error } = useCompleteProposals();

    if (loading) {
        return (
            <AppLayout chairPersonAddress={chairPerson}>
                <div className="flex justify-center items-center min-h-[400px]">
                    <div className="text-lg">Loading proposals...</div>
                </div>
            </AppLayout>
        );
    }

    if (error) {
        return (
            <AppLayout chairPersonAddress={chairPerson}>
                <div className="flex justify-center items-center min-h-[400px]">
                    <div className="text-lg text-red-500">Error loading proposals: {error}</div>
                </div>
            </AppLayout>
        );
    }
    return (
        <AppLayout chairPersonAddress={chairPerson}>
            <div className="flex w-full flex-col gap-6">
                <Tabs defaultValue="active" className="mt-4">
                    <TabsList>
                        <TabsTrigger value="active" className="cursor-pointer">
                            Active
                        </TabsTrigger>
                        <TabsTrigger
                            value="inactive"
                            className="cursor-pointer"
                        >
                            InActive
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="active">
                        {activeProposals.length === 0 ? (
                            <span>No active proposals</span>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mx-auto">
                                {activeProposals.map((p) => (
                                    <ProposalCard
                                        key={p.id}
                                        {...p}
                                        handleVote={() => {}}
                                    />
                                ))}
                            </div>
                        )}
                    </TabsContent>
                    <TabsContent value="inactive">
                        {inactiveProposals.length === 0 ? (
                            <span>No inactive proposals</span>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 mx-auto">
                                {inactiveProposals.map((p) => (
                                    <ProposalCard
                                        key={p.id}
                                        {...p}
                                        handleVote={() => {}}
                                    />
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>
        </AppLayout>
    );
}

export default App;
