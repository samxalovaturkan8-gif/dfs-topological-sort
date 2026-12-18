# AI-assisted revision: input order, DFS comments, and test checks.
# Edge convention: A -> B means course A must be completed BEFORE course B.

WHITE = 0
GRAY = 1
BLACK = 2


class CycleError(Exception):
    """Raised when a cycle is found in the graph."""
    pass


def topological_sort(graph):

    # Python 3.7+ dictionaries preserve insertion order.
    # Keep input order and include courses listed only as neighbours.
    state = dict.fromkeys(graph, WHITE)
    for neighbours in graph.values():
        for vertex in neighbours:
            state[vertex] = WHITE

    result = []
    current_path = []

    def dfs(vertex):

        # GRAY means the vertex is currently being explored
        state[vertex] = GRAY
        current_path.append(vertex)

        for neighbour in graph.get(vertex, []):

            # A GRAY neighbour is already on the current DFS path.
            # Therefore, reaching it again means a directed cycle exists.
            if state[neighbour] == GRAY:

                start = current_path.index(neighbour)
                cycle = current_path[start:] + [neighbour]

                raise CycleError(
                    "Cycle detected: " + " -> ".join(cycle)
                )

            # Explore neighbours that have not been visited yet
            elif state[neighbour] == WHITE:
                dfs(neighbour)

        current_path.pop()

        # BLACK means all neighbours have been completely explored
        state[vertex] = BLACK

        # For u -> v, v finishes before u in a DAG.
        # Reversing the finishing list puts each prerequisite first.
        result.append(vertex)

    # Only values change during DFS. All keys are already present.
    # Start a new DFS tree for every remaining WHITE vertex.
    for vertex in state:

        if state[vertex] == WHITE:
            dfs(vertex)

    return result[::-1]


def is_valid_order(graph, order):

    # Collect all vertices
    vertices = set(graph)

    for neighbours in graph.values():
        for vertex in neighbours:
            vertices.add(vertex)

    # Check that every vertex appears exactly once
    if len(order) != len(vertices):
        return False

    if set(order) != vertices:
        return False

    # Store the position of each vertex
    positions = {}

    for index, vertex in enumerate(order):
        positions[vertex] = index

    # Check that every vertex comes before its neighbours
    for vertex in graph:
        for neighbour in graph[vertex]:

            if positions[vertex] >= positions[neighbour]:
                return False

    return True


if __name__ == "__main__":

    # Test 1: Normal graph
    courses = {
        "A": ["D"],
        "B": ["D", "F"],
        "C": ["G"],
        "D": ["E"],
        "E": ["G"],
        "F": ["G"],
        "G": []
    }

    try:
        order = topological_sort(courses)

        print("Topological order:", order)
        print("Is valid:", is_valid_order(courses, order))

    except CycleError as error:
        print(error)

    # Test 2: Cycle detection
    courses["G"] = ["D"]

    try:
        topological_sort(courses)

    except CycleError as error:
        print(error)

    # Test 3: Empty graph
    print("Empty graph:", topological_sort({}))

    # Test 4: Self-loop
    try:
        topological_sort({"A": ["A"]})

    except CycleError as error:
        print(error)

    # Test 5: Neighbour-only vertex
    graph = {"A": ["B"]}

    print("Neighbour-only vertex:", topological_sort(graph))
