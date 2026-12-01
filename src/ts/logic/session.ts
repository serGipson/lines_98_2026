import adapter from "../../adapter";

adapter.init()
    .then(() => {
        adapter.session.open()
            .catch((error) => {
                console.error("session control error", error);
                adapter.session.showPopup();
            })
            .finally(() => {
                console.log("session control finished");
            });
    });