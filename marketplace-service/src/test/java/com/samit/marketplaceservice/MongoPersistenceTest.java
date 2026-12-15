package com.samit.marketplaceservice;

import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;
import reactor.test.StepVerifier;

import java.util.UUID;

@SpringBootTest
class MongoPersistenceTest {

    @Autowired
    private ReactiveMongoTemplate mongoTemplate;

    @Test
    void testMongoPersistence() {

        String collection = "persistence_test";
        String id = UUID.randomUUID().toString();

        Document document = new Document("_id", id)
                .append("message", "MongoDB persistence test");

        StepVerifier.create(
                        mongoTemplate.insert(document, collection)
                                .then(mongoTemplate.findById(
                                        id, Document.class, collection))
                )
                .expectNextMatches(result ->
                        "MongoDB persistence test"
                                .equals(result.getString("message")))
                .verifyComplete();

        StepVerifier.create(
                        mongoTemplate.remove(document, collection)
                )
                .expectNextMatches(result ->
                        result.getDeletedCount() == 1)
                .verifyComplete();

        StepVerifier.create(
                        mongoTemplate.findById(
                                id, Document.class, collection)
                )
                .verifyComplete();
    }
}